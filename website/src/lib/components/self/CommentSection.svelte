<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as Card from '$lib/components/ui/card';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as HoverCard from '$lib/components/ui/hover-card';
	import { Badge } from '$lib/components/ui/badge';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { SentIcon, Loading03Icon, FavouriteIcon } from '@hugeicons/core-free-icons';
	import { USER_DATA } from '$lib/stores/user-data';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { formatTimeAgo, getPublicUrl, isApplePlatform } from '$lib/utils';
	import { onMount } from 'svelte';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';
	import UserProfilePreview from '$lib/components/self/UserProfilePreview.svelte';
	import UserName from '$lib/components/self/UserName.svelte';
	import Kbd from '$lib/components/self/Kbd.svelte';
	import { websocketController } from '$lib/stores/websocket';
	import { haptic } from '$lib/stores/haptics';

	const { coinSymbol } = $props<{ coinSymbol: string }>();
	import type { Comment } from '$lib/types/comment';
	let comments = $state<Comment[]>([]);
	let newComment = $state('');
	let isSubmitting = $state(false);
	let isLoading = $state(true);
	let shouldSignIn = $state(false);
	let expandedComments = $state(new Set<number>());
	let submitModifier = $state<'⌘' | 'Ctrl'>('Ctrl');

	onMount(() => {
		if (isApplePlatform()) submitModifier = '⌘';
	});

	const MAX_COMMENTS = 50;
	const MAX_LINES_PREVIEW = 3;

	$effect(() => {
		websocketController.setCoin(coinSymbol);
		websocketController.subscribeToComments(coinSymbol, handleWebSocketMessage);

		return () => {
			websocketController.unsubscribeFromComments(coinSymbol);
		};
	});

	function handleWebSocketMessage(message: { type: string; data?: any }) {
		switch (message.type) {
			case 'new_comment':
				// check if comment already exists
				const commentExists = comments.some((c) => c.id === message.data.id);
				if (!commentExists) {
					comments = [message.data, ...comments.slice(0, MAX_COMMENTS - 1)];
				}
				break;
			case 'comment_liked':
				const commentIndex = comments.findIndex((c) => c.id === message.data.commentId);
				if (commentIndex !== -1) {
					comments[commentIndex] = {
						...comments[commentIndex],
						likesCount: message.data.likesCount,
						isLikedByUser:
							message.data.userId === Number($USER_DATA?.id)
								? message.data.isLikedByUser
								: comments[commentIndex].isLikedByUser
					};
				}
				break;
		}
	}

	async function loadComments() {
		try {
			const response = await fetch(`/api/coin/${coinSymbol}/comments`);
			if (response.ok) {
				const result = await response.json();
				comments = result.comments.slice(0, MAX_COMMENTS);
			}
		} catch (e) {
			console.error('Failed to load comments:', e);
		} finally {
			isLoading = false;
		}
	}

	async function submitComment() {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}

		if (!newComment.trim()) return;

		isSubmitting = true;
		try {
			const response = await fetch(`/api/coin/${coinSymbol}/comments`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ content: newComment.trim() })
			});

			if (response.ok) {
				const result = await response.json();
				// check if comment already exists (from ws) before adding
				const commentExists = comments.some((c) => c.id === result.comment.id);
				if (!commentExists) {
					comments = [result.comment, ...comments.slice(0, MAX_COMMENTS - 1)];
				}
				newComment = '';
				haptic.trigger('light');
			} else {
				const error = await response.json();
				toast.error(translateText(error.message || m.failed_to_post_comment()));
			}
		} catch (e) {
			toast.error(m.failed_to_post_comment());
		} finally {
			isSubmitting = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			e.preventDefault();
			submitComment();
		}
	}
	async function toggleLike(commentId: number) {
		if (!$USER_DATA) {
			goto('/');
			return;
		}

		const commentIndex = comments.findIndex((c) => c.id === commentId);
		if (commentIndex === -1) return;

		const comment = comments[commentIndex];
		const wasLiked = comment.isLikedByUser;

		comments[commentIndex] = {
			...comment,
			isLikedByUser: !wasLiked,
			likesCount: wasLiked ? comment.likesCount - 1 : comment.likesCount + 1
		};

		const rollback = () => {
			const index = comments.findIndex((c) => c.id === commentId);
			if (index !== -1) {
				comments[index] = {
					...comments[index],
					isLikedByUser: wasLiked,
					likesCount: comment.likesCount
				};
			}
		};

		fetch(`/api/coin/${coinSymbol}/comments/${commentId}/like`, {
			method: wasLiked ? 'DELETE' : 'POST',
			headers: { 'Content-Type': 'application/json' }
		})
			.then((response) => {
				if (!response.ok) rollback();
			})
			.catch(rollback);
	}

	function handleLikeClick(commentId: number) {
		if (!$USER_DATA) {
			shouldSignIn = true;
			return;
		}
		haptic.trigger('light');
		toggleLike(commentId);
	}

	function toggleCommentExpansion(commentId: number) {
		if (expandedComments.has(commentId)) {
			expandedComments.delete(commentId);
		} else {
			expandedComments.add(commentId);
		}
		expandedComments = new Set(expandedComments);
	}

	function shouldTruncateComment(content: string): boolean {
		const lines = content.split('\n');
		return lines.length > MAX_LINES_PREVIEW;
	}

	function getTruncatedContent(content: string): string {
		const lines = content.split('\n');
		return lines.slice(0, MAX_LINES_PREVIEW).join('\n');
	}

	function parseMentions(
		text: string
	): Array<{ type: 'text'; value: string } | { type: 'mention'; username: string }> {
		const parts: Array<{ type: 'text'; value: string } | { type: 'mention'; username: string }> =
			[];
		const regex = /@([a-zA-Z0-9_]{3,30})\b/g;
		let lastIndex = 0;
		let match;
		while ((match = regex.exec(text)) !== null) {
			if (match.index > lastIndex) {
				parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
			}
			parts.push({ type: 'mention', username: match[1] });
			lastIndex = regex.lastIndex;
		}
		if (lastIndex < text.length) {
			parts.push({ type: 'text', value: text.slice(lastIndex) });
		}
		return parts;
	}

	$effect(() => {
		loadComments();
	});
</script>

<SignInConfirmDialog bind:open={shouldSignIn} />

<Card.Root>
	<Card.Header>
		<Card.Title class="inline-box">
			{m.comments_count({ count: comments.length })}
		</Card.Title>
	</Card.Header>
	<Card.Content class="card-content-2">
		{#if $USER_DATA}
			<div class="stack-3">
				<div class="part-3">
					<Textarea
						bind:value={newComment}
						placeholder={m.share_your_thoughts_about_this_coin()}
						class="comment-section-textarea"
						style="word-break: break-word; overflow-wrap: break-word;"
						maxlength={500}
						onkeydown={handleKeydown}
					/>
					<Kbd class="comment-section-kbd">
						{m.submitmodifier_enter({ submitModifier: submitModifier === '⌘' ? '⌘' : 'Ctrl' })}
					</Kbd>
				</div>
				<div class="bar-2">
					<span class="fine-print">
						{m.count_500_characters({ count: newComment.length })}
					</span>
					<Button onclick={submitComment} disabled={!newComment.trim() || isSubmitting} size="sm">
						{#if isSubmitting}
							<HugeiconsIcon icon={Loading03Icon} class="icon" />
							{m.posting()}
						{:else}
							<HugeiconsIcon icon={SentIcon} class="" />
							{m.post()}
						{/if}
					</Button>
				</div>
			</div>
		{:else}
			<div class="part-2">
				<p class="note-2">{m.sign_in_to_join_the_discussion()}</p>
				<Button onclick={() => (shouldSignIn = true)} size="sm">{m.sign_in()}</Button>
			</div>
		{/if}

		{#if isLoading}
			<div class="part-2">
				<HugeiconsIcon icon={Loading03Icon} class="comment-section-icon" />
			</div>
		{:else if comments.length === 0}
			<div class="part-2">
				<p class="note-5">
					{m.no_comments_yet_be_the_first()}
				</p>
			</div>
		{:else}
			<div class="card-content-2">
				{#each comments as comment (comment.id)}
					{@const isExpanded = expandedComments.has(comment.id)}
					{@const shouldTruncate = shouldTruncateComment(comment.content)}
					{@const displayContent =
						shouldTruncate && !isExpanded ? getTruncatedContent(comment.content) : comment.content}

					<div class="spaced-5">
						<div class="inline-box-9">
							<button onclick={() => goto(`/user/${comment.userUsername}`)} class="button-3">
								<Avatar.Root class="comment-section-avatar">
									<Avatar.Image src={getPublicUrl(comment.userImage)} alt={comment.userName} />
									<Avatar.Fallback>{comment.userName?.charAt(0) || '?'}</Avatar.Fallback>
								</Avatar.Root>
							</button>
							<div class="stack-4">
								<div class="inline-box">
									<HoverCard.Root>
										<HoverCard.Trigger
											class="comment-section-hover-card-trigger"
											href="/user/{comment.userUsername}"
										>
											<span class="ellipsis-5"
												><UserName
													name={comment.userName}
													nameColor={comment.userNameColor}
													username={comment.userUsername}
												/></span
											>
										</HoverCard.Trigger>
										<HoverCard.Content class="hover-card-content" side="top" sideOffset={3}>
											<UserProfilePreview userId={comment.userId} />
										</HoverCard.Content>
									</HoverCard.Root>
									<button
										onclick={() => goto(`/user/${comment.userUsername}`)}
										class="button-4"
									>
										<Badge variant="outline" class="comment-section-badge">
											<span class="ellipsis-2">@{comment.userUsername}</span>
										</Badge>
									</button>
									<span class="fine-print-6">
										{formatTimeAgo(comment.createdAt)}
									</span>
								</div>
								<div class="stack-2">
									<p
										class="copy-11"
										style="word-break: break-word; overflow-wrap: break-word;"
									>
										{#each parseMentions(displayContent) as part}
											{#if part.type === 'mention'}
												<a
													href="/user/{part.username}"
													class="link-2">@{part.username}</a
												>
											{:else}
												{part.value}
											{/if}
										{/each}
									</p>

									{#if shouldTruncate}
										<button
											onclick={() => toggleCommentExpansion(comment.id)}
											class="button-5"
										>
											{isExpanded ? m.read_less() : m.read_more()}
										</button>
									{/if}
								</div>
							</div>
							<div class="inline-box-10">
								<Button
									variant="ghost"
									size="sm"
									onclick={() => handleLikeClick(comment.id)}
									aria-label="{m.like()} ({comment.likesCount})"
									aria-pressed={comment.isLikedByUser}
									class="comment-section-button {comment.isLikedByUser
										? 'comment-section-button-2'
										: 'comment-section-button-3'}"
								>
									<HugeiconsIcon
										icon={FavouriteIcon}
										class=" {comment.isLikedByUser ? 'comment-section-icon-2' : ''}"
									/>
									{#if comment.likesCount > 0}
										<span class="copy-3">{comment.likesCount}</span>
									{/if}
								</Button>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</Card.Content>
</Card.Root>

<style>
	:global(.comment-section-textarea) {
		min-height: 80px;
		width: 100%;
		padding-right: 5rem;
		padding-bottom: 2rem;
		overflow-wrap: break-word;
	}

	:global(.comment-section-kbd) {
		pointer-events: none;
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		display: none;
		background-color: var(--muted);
		opacity: 70%;
	}

	@media (width >= 40rem) {
		:global(.comment-section-kbd) {
			display: inline-flex;
		}
	}

	:global(.comment-section-icon) {
		margin-inline: auto;
		height: 1.5rem;
		width: 1.5rem;
		animation: spin 1s linear infinite;
	}

	.spaced-5 {
		border-bottom-style: solid;
		border-bottom-width: 1px;
		border-color: var(--border);
		padding-bottom: 1rem;
	}

	.spaced-5:last-child {
		border-bottom-style: solid;
		border-bottom-width: 0px;
	}

	.inline-box-9 {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
	}

	.button-3 {
		flex-shrink: 0;
		cursor: pointer;
	}

	:global(.comment-section-avatar) {
		height: 2rem;
		width: 2rem;
	}

	:global(.comment-section-hover-card-trigger) {
		max-width: 120px;
		min-width: 0;
		flex-shrink: 1;
		cursor: pointer;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		text-underline-offset: 4px;
	}

	@media (hover: hover) {
		:global(.comment-section-hover-card-trigger:hover) {
			text-decoration-line: underline;
		}
	}

	:global(.comment-section-hover-card-trigger:focus-visible) {
		outline-style: solid;
		outline-width: 2px;
		outline-offset: 8px;
	}

	@media (width >= 40rem) {
		:global(.comment-section-hover-card-trigger) {
			max-width: 180px;
			font-size: 1rem;
			line-height: 1.5;
		}
	}

	.ellipsis-5 {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.button-4 {
		max-width: 80px;
		flex-shrink: 0;
		cursor: pointer;
	}

	@media (width >= 40rem) {
		.button-4 {
			max-width: none;
		}
	}

	:global(.comment-section-badge) {
		width: 100%;
		justify-content: flex-start;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.fine-print-6 {
		flex-shrink: 0;
		font-size: 0.75rem;
		line-height: 1.3333;
		white-space: nowrap;
		color: var(--muted-foreground);
	}

	.copy-11 {
		font-size: 0.875rem;
		line-height: 1.625;
		overflow-wrap: break-word;
		white-space: pre-wrap;
	}

	.link-2 {
		font-weight: 500;
		color: var(--primary);
	}

	@media (hover: hover) {
		.link-2:hover {
			text-decoration-line: underline;
		}
	}

	.button-5 {
		cursor: pointer;
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
		color: var(--primary);
		transition-property: color, background-color, border-color, outline-color, text-decoration-color, fill, stroke;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		.button-5:hover {
			color: color-mix(in oklab, var(--primary) 80%, transparent);
			text-decoration-line: underline;
		}
	}

	.inline-box-10 {
		display: flex;
		flex-shrink: 0;
		align-items: center;
	}

	:global(.comment-section-button) {
		display: flex;
		height: auto;
		align-items: center;
		gap: 0.25rem;
		padding: 0.5rem;
	}

	:global(.comment-section-button-2) {
		color: var(--destructive);
	}

	@media (hover: hover) {
		:global(.comment-section-button-2:hover) {
			color: var(--destructive);
		}
	}

	:global(.comment-section-button-3) {
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		:global(.comment-section-button-3:hover) {
			color: var(--foreground);
		}
	}

	:global(.comment-section-icon-2) {
		fill: currentcolor;
	}
</style>
