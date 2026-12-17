import { SmilePlus } from 'lucide-react';
import { REACTION_EMOJIS, groupReactions } from '~/utils/reactions';
import type { Reaction } from '~/types';

/**
 * The "add a reaction" button next to a bubble (shown on hover, and on a long press on a phone) with the emoji to pick,
 * and the pills that sit under the bubble. One reaction per person: picking the same emoji again removes it.
 */
export const ReactionTrigger = ({
	open,
	onOpenChange,
	onPick,
	disabled,
	side,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onPick: (emoji: string) => void;
	disabled?: boolean;
	side: 'left' | 'right';
}) => (
	<div className='relative self-end pb-1'>
		<button
			type='button'
			aria-label='Add a reaction'
			title='Add a reaction'
			disabled={disabled}
			onClick={() => onOpenChange(!open)}
			className={`flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm ring-1 ring-gray-200 transition hover:text-[#641368] focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-30 md:opacity-0 md:group-hover:opacity-100 ${
				open ? 'opacity-100' : 'opacity-60'
			}`}
		>
			<SmilePlus size={15} />
		</button>
		{open && (
			<>
				{/* click anywhere else to close */}
				<div className='fixed inset-0 z-30' onClick={() => onOpenChange(false)} aria-hidden />
				<div
					className={`absolute bottom-full z-40 mb-2 flex gap-0.5 rounded-full border border-gray-200 bg-white px-1.5 py-1 shadow-lg ${
						side === 'right' ? 'right-0' : 'left-0'
					}`}
					role='menu'
					aria-label='Pick a reaction'
				>
					{REACTION_EMOJIS.map((emoji) => (
						<button
							key={emoji}
							type='button'
							role='menuitem'
							aria-label={`React with ${emoji}`}
							onClick={() => {
								onPick(emoji);
								onOpenChange(false);
							}}
							className='flex h-9 w-9 items-center justify-center rounded-full text-lg leading-none transition hover:scale-110 hover:bg-purple-50'
						>
							{emoji}
						</button>
					))}
				</div>
			</>
		)}
	</div>
);

/** The reactions under a bubble: one pill per emoji with its count; my own reaction is highlighted and clickable to undo */
export const ReactionPills = ({
	reactions,
	meId,
	nameOf,
	onToggle,
}: {
	reactions?: Reaction[];
	meId?: string;
	nameOf?: (userId: string) => string;
	onToggle: (emoji: string) => void;
}) => {
	const groups = groupReactions(reactions, meId, nameOf);
	if (!groups.length) return null;
	return (
		<div className='mt-1 flex flex-wrap gap-1'>
			{groups.map((group) => (
				<button
					key={group.emoji}
					type='button'
					title={group.names.join(', ')}
					aria-label={`${group.emoji} ${group.count}`}
					onClick={() => onToggle(group.emoji)}
					className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs shadow-sm transition ${
						group.mine ? 'border-[#641368] bg-[#641368]/10 text-[#641368]' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
					}`}
				>
					<span className='text-sm leading-none'>{group.emoji}</span>
					<span className='font-medium tabular-nums'>{group.count}</span>
				</button>
			))}
		</div>
	);
};
