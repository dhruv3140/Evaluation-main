const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

let t, ann, bob, cat, chatId, otherChatId, messageId;

const react = (socket, payload) => new Promise((resolve) => socket.emit('reactToMessage', payload, resolve));

before(async () => {
	t = await startTestServer();
	[ann, bob, cat] = [await t.register('Ann'), await t.register('Bob'), await t.register('Cat')];
	chatId = (await t.api('POST', '/chats', { token: ann.token, body: { userId: bob.user._id } })).body.chat._id;
	otherChatId = (await t.api('POST', '/chats', { token: ann.token, body: { userId: cat.user._id } })).body.chat._id;
	const a = await t.socketFor(ann.token);
	messageId = '65f000000000000000000101';
	await new Promise((r) => a.emit('newMessage', { chatId, message: 'react to me', _id: messageId }, r));
});
after(() => t.stop());

const reactionsOf = async (id, inChat = chatId, token = ann.token) => {
	const { body } = await t.api('GET', `/messages/${inChat}`, { token });
	return body.messages.find((m) => m._id === id).reactions;
};

test('a reaction reaches both people live and is stored with the message', async () => {
	const [a, b] = [await t.socketFor(ann.token), await t.socketFor(bob.token)];
	const toAnn = t.waitFor(a, 'messageReaction');
	const toBob = t.waitFor(b, 'messageReaction');
	const ack = await react(b, { chatId, messageId, emoji: '👍' });
	assert.equal(ack.ok, true);

	const payload = await toAnn;
	assert.deepEqual(payload, { chatId, messageId, reactions: [{ user: bob.user._id, emoji: '👍' }] });
	assert.deepEqual(await toBob, payload);
	// after a reload the reaction is still there
	assert.deepEqual(await reactionsOf(messageId), [{ user: bob.user._id, emoji: '👍' }]);
});

test('one reaction per person: another emoji replaces it, the same emoji again removes it', async () => {
	const b = await t.socketFor(bob.token);
	await react(b, { chatId, messageId, emoji: '❤️' });
	assert.deepEqual(await reactionsOf(messageId), [{ user: bob.user._id, emoji: '❤️' }]);

	const a = await t.socketFor(ann.token);
	const cleared = t.waitFor(a, 'messageReaction');
	await react(b, { chatId, messageId, emoji: '❤️' });
	assert.deepEqual((await cleared).reactions, []);
	assert.deepEqual(await reactionsOf(messageId), []);
});

test('two people on the same message: counts add up and each can undo their own', async () => {
	const [a, b] = [await t.socketFor(ann.token), await t.socketFor(bob.token)];
	await react(b, { chatId, messageId, emoji: '😂' });
	await react(a, { chatId, messageId, emoji: '😂' });
	assert.equal((await reactionsOf(messageId)).length, 2);

	await react(a, { chatId, messageId, emoji: '😂' });
	assert.deepEqual(await reactionsOf(messageId), [{ user: bob.user._id, emoji: '😂' }]);
	await react(b, { chatId, messageId, emoji: '😂' });
});

test('a stranger cannot react, and an unknown chat is refused', async () => {
	const c = await t.socketFor(cat.token);
	const outsider = await react(c, { chatId, messageId, emoji: '👍' });
	assert.equal(outsider.ok, false);
	assert.deepEqual(await reactionsOf(messageId), []);

	const nowhere = await react(c, { chatId: '65f000000000000000000999', messageId, emoji: '👍' });
	assert.equal(nowhere.ok, false);
});

test('an emoji outside the list is refused', async () => {
	const b = await t.socketFor(bob.token);
	const ack = await react(b, { chatId, messageId, emoji: '🚀' });
	assert.equal(ack.ok, false);
	assert.deepEqual(await reactionsOf(messageId), []);
});

test('a message of another chat cannot be reacted to through this chat', async () => {
	const c = await t.socketFor(cat.token);
	const foreignId = '65f000000000000000000102';
	await new Promise((r) => c.emit('newMessage', { chatId: otherChatId, message: 'elsewhere', _id: foreignId }, r));

	const b = await t.socketFor(bob.token);
	const ack = await react(b, { chatId, messageId: foreignId, emoji: '👍' });
	assert.equal(ack.ok, false);
	assert.deepEqual(await reactionsOf(foreignId, otherChatId), []);
});

test('reactions come back with a page of messages, so a reload keeps them', async () => {
	const b = await t.socketFor(bob.token);
	await react(b, { chatId, messageId, emoji: '🙏' });
	const { body } = await t.api('GET', `/messages/${chatId}`, { token: bob.token });
	const message = body.messages.find((m) => m._id === messageId);
	assert.deepEqual(message.reactions, [{ user: bob.user._id, emoji: '🙏' }]);
});
