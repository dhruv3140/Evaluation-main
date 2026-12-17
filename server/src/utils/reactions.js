// The reactions the app offers. The server keeps its own copy: a client may only send one of these.
const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const isReaction = (emoji) => REACTION_EMOJIS.includes(emoji);

module.exports = { REACTION_EMOJIS, isReaction };
