import type { Reaction } from '~/types';

/** The emoji a message can be given. The server keeps the same list and refuses anything else. */
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;

export interface ReactionGroup {
	emoji: string;
	count: number;
	/** the people who picked it, so a pill can say who */
	names: string[];
	mine: boolean;
}

/** Reactions counted by emoji, in the order the emoji first appeared, so the pills don't jump around */
export const groupReactions = (reactions: Reaction[] | undefined, meId?: string, nameOf?: (userId: string) => string): ReactionGroup[] => {
	const groups = new Map<string, ReactionGroup>();
	for (const reaction of reactions || []) {
		const group = groups.get(reaction.emoji) || { emoji: reaction.emoji, count: 0, names: [], mine: false };
		group.count += 1;
		group.names.push(nameOf?.(reaction.user) || 'Someone');
		group.mine = group.mine || reaction.user === meId;
		groups.set(reaction.emoji, group);
	}
	return [...groups.values()];
};
