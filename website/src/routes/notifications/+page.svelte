<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import { ScrollArea } from '$lib/components/ui/scroll-area/index.js';
	import { Separator } from '$lib/components/ui/separator/index.js';
	import SEO from '$lib/components/self/SEO.svelte';
	import NotificationsSkeleton from '$lib/components/self/skeletons/NotificationsSkeleton.svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Notification01Icon,
		Settings01Icon,
		TradeUpIcon,
		Alert02Icon,
		Target03Icon,
		Award01Icon,
		UserGroupIcon,
		CheckmarkCircle01Icon,
		Cancel01Icon
	} from '@hugeicons/core-free-icons';
	import { onMount } from 'svelte';
	import {
		NOTIFICATIONS,
		fetchNotifications,
		markNotificationsAsRead
	} from '$lib/stores/notifications';
	import { USER_DATA } from '$lib/stores/user-data';
	import { formatTimeAgo, formatValue, getPublicUrl } from '$lib/utils';
	import { goto } from '$app/navigation';
	import { toast } from 'svelte-sonner';
	import NotificationItem from './NotificationItem.svelte';
	import * as Avatar from '$lib/components/ui/avatar';

	let loading = $state(true);
	let newNotificationIds = $state<number[]>([]);
	let friendRequests = $state<any[]>([]);
	let requestLoading = $state(false);

	onMount(async () => {
		if (!$USER_DATA) {
			goto('/');
			return;
		}

		try {
			await Promise.all([fetchNotifications(), fetchFriendRequests()]);

			const unreadIds = ($NOTIFICATIONS || []).filter((n) => !n.isRead).map((n) => n.id);
			newNotificationIds = unreadIds;

			await markNotificationsAsRead();
		} catch (error) {
			toast.error(m.failed_to_load_notifications());
		} finally {
			loading = false;
		}
	});

	async function fetchFriendRequests() {
		try {
			const res = await fetch('/api/friends/requests');
			if (res.ok) {
				const d = await res.json();
				friendRequests = d.requests || [];
			}
		} catch {}
	}

	async function respondToRequest(friendshipId: number, targetUserId: number, action: 'accept' | 'decline') {
		requestLoading = true;
		try {
			const res = await fetch('/api/friends', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					targetUserId,
					action
				})
			});

			if (!res.ok) {
				const d = await res.json();
				toast.error(translateText(d.error || m.failed_to_action_request({ action: action === 'accept' ? m.accept() : m.decline() })));
				return;
			}
			friendRequests = friendRequests.filter((r) => r.id !== friendshipId);
			toast.success(translateText(action === 'accept' ? m.friend_request_accepted() : m.request_declined()));
		} catch {
			toast.error(m.network_error());
		} finally {
			requestLoading = false;
		}
	}

	function getNotificationIcon(type: string) {
		switch (type) {
			case 'HOPIUM':
				return Target03Icon;
			case 'TRANSFER':
				return TradeUpIcon;
			case 'RUG_PULL':
				return Alert02Icon;
			case 'BATTLEPASS':
				return Award01Icon;
			case 'FRIEND':
				return UserGroupIcon;
			case 'SYSTEM':
				return Settings01Icon;
			default:
				return Notification01Icon;
		}
	}

	function getNotificationColorClasses(type: string, isNew: boolean, isRead: boolean) {
		const base =
			'notifications-cell';

		if (isNew) {
			return `${base} notifications-cell-2`;
		}

		if (!isRead) {
			const colors = {
				HOPIUM: 'notifications-cell-3',
				TRANSFER: 'notifications-cell-4',
				RUG_PULL: 'notifications-cell-5',
				SYSTEM: 'notifications-cell-3',
				BATTLEPASS: 'notifications-cell-6',
				FRIEND: 'notifications-cell-3'
			};
			return `${base} ${colors[type as keyof typeof colors] || 'notifications-cell-7'}`;
		}

		return base;
	}

	function getNotificationIconColorClasses(type: string) {
		const colors = {
			HOPIUM: 'notifications-cell-8 ',
			TRANSFER: 'notifications-cell-9 ',
			RUG_PULL: 'notifications-cell-10 ',
			SYSTEM: 'notifications-cell-8 ',
			BATTLEPASS: 'notifications-cell-11 ',
			FRIEND: 'notifications-cell-8 '
		};
		return colors[type as keyof typeof colors] || 'notifications-cell-12';
	}
</script>

<SEO
	title={m.notifications()}
	description="View your notifications and updates from Catplay."
/>

<div class="page page-narrow">
	<header class="header">
		<div>
			<h1 class="input">{m.notifications()}</h1>
		</div>
	</header>

	<div class="{friendRequests.length > 0 ? 'state' : ''}">
		{#if $USER_DATA && friendRequests.length > 0}
			<div class="part-9">
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.friend_requests_count({ count: friendRequests.length })}</Card.Title>
						<Card.Description>{m.accept_or_decline_pending_friend_requests()}</Card.Description>
					</Card.Header>
					<Card.Content>
						<div class="stack-3">
							{#each friendRequests as request}
								<div class="box">
									<div class="inline-box-2">
										<Avatar.Root class="notifications-avatar">
											{#if request.requesterImage}
												<Avatar.Image src={getPublicUrl(request.requesterImage)} />
											{/if}
											<Avatar.Fallback class="title"
												>{request.requesterName?.charAt(0)?.toUpperCase() || '?'}</Avatar.Fallback
											>
										</Avatar.Root>
										<div class="sized">
											<button
												class="button-3"
												onclick={() => goto(`/user/${request.requesterUsername}`)}
											>
												@{request.requesterUsername}
											</button>
											<div class="fine-print-2">
												{request.requesterName}
											</div>
										</div>
									</div>
									<div class="inline-box-9">
										<Button
											size="sm"
											class="part"
											onclick={() => respondToRequest(request.id, request.requesterId, 'accept')}
											disabled={requestLoading}
										>
											<HugeiconsIcon icon={CheckmarkCircle01Icon} class="icon-2" />
											{m.accept()}
										</Button>
										<Button
											size="sm"
											variant="outline"
											class="notifications-button"
											onclick={() => respondToRequest(request.id, request.requesterId, 'decline')}
											disabled={requestLoading}
										>
											<HugeiconsIcon icon={Cancel01Icon} class="icon-2" />
											{m.decline()}
										</Button>
									</div>
								</div>
							{/each}
						</div>
					</Card.Content>
				</Card.Root>
			</div>
		{/if}

		<Card.Root class="card-4">
		<Card.Content>
			{#if !$USER_DATA}
				<div class="spaced-2">
					<div
						class="center-3"
					>
						<HugeiconsIcon icon={Notification01Icon} class="notifications-icon-32" />
					</div>
					<h3 class="title-2">{m.please_sign_in()}</h3>
					<p class="tone-muted">{m.you_need_to_be_signed_in()}</p>
				</div>
			{:else if loading}
				<NotificationsSkeleton />
			{:else if !$NOTIFICATIONS || $NOTIFICATIONS.length === 0}
				<div class="spaced-2">
					<div
						class="center-3"
					>
						<HugeiconsIcon icon={Notification01Icon} class="notifications-icon-32" />
					</div>
					<h3 class="title-2">{m.no_notifications_yet()}</h3>
					<p class="tone-muted">{m.youll_see_updates_about_your_activities()}</p>
				</div>
			{:else}
				<ScrollArea class="notifications-scroll-area">
					<div class="stack-2">
						{#each $NOTIFICATIONS as notification, index (notification.id)}
							{@const IconComponent = getNotificationIcon(notification.type)}
							{@const isNewNotification = newNotificationIds.includes(notification.id)}
							<NotificationItem {notification} isNew={isNewNotification}>
								<div
									class="notifications-center {getNotificationIconColorClasses(
										notification.type
									)}"
								>
									<HugeiconsIcon icon={IconComponent} class="icon-16" />
								</div>
								<div class="sized">
									<div class="inline-box-10">
										<h3 class="title-3">{translateText(notification.title)}</h3>
										{#if !notification.isRead && !isNewNotification}
											<div class="dot-2"></div>
										{/if}
										{#if isNewNotification}
											<Badge variant="default" class="notifications-badge">{m.new()}</Badge>
										{/if}
									</div>

									<p class="fine-print-6">
										{translateText(notification.message)}
									</p>

									<p class="fine-print-7">
										{formatTimeAgo(notification.createdAt)}
									</p>

									{#if notification.data}
										<div class="inline-box-11">
											{#if notification.data.profit !== undefined}
												<Badge
													variant={notification.data.profit > 0 ? 'success' : 'destructive'}
													class="notifications-badge-2"
												>
													{notification.data.profit > 0 ? '+' : ''}{formatValue(
														notification.data.profit
													)}
												</Badge>
											{/if}
											{#if notification.data.resolution}
												<Badge variant="outline" class="notifications-badge-2">
													{m.resolved_resolution({ resolution: notification.data.resolution })}
												</Badge>
											{/if}
										</div>
									{/if}
								</div>

								<div class="part-10">
									<p class="fine-print-8">
										{formatTimeAgo(notification.createdAt)}
									</p>
								</div>
							</NotificationItem>

							{#if index < $NOTIFICATIONS.length - 1}
								<Separator />
							{/if}
						{/each}
					</div>
				</ScrollArea>
			{/if}
		</Card.Content>
	</Card.Root>
	</div>
</div>

<style>
	.part-9 {
		align-self: flex-start;
	}

	.box {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	:global(.notifications-avatar) {
		height: 2.5rem;
		width: 2.5rem;
		flex-shrink: 0;
		border-style: solid;
		border-width: 1px;
	}

	.button-3 {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	@media (hover: hover) {
		.button-3:hover {
			text-decoration-line: underline;
		}
	}

	.inline-box-9 {
		margin-top: 0.75rem;
		display: flex;
		gap: 0.5rem;
	}

	:global(.notifications-button) {
		flex: 1;
		color: var(--muted-foreground);
	}

	.center-3 {
		margin-inline: auto;
		margin-bottom: 1rem;
		display: flex;
		height: 4rem;
		width: 4rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: var(--muted);
	}

	:global(.notifications-icon-32) {
		height: 2rem;
		width: 2rem;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		:global(.notifications-scroll-area) {
			height: 600px;
		}
	}

	:global(.notifications-center) {
		display: flex;
		height: 2rem;
		width: 2rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
	}

	.inline-box-10 {
		margin-bottom: 0.25rem;
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.title-3 {
		min-width: 0;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		overflow-wrap: break-word;
	}

	.dot-2 {
		margin-top: 0.375rem;
		height: 0.5rem;
		width: 0.5rem;
		flex-shrink: 0;
		border-radius: 9999px;
		background-color: var(--primary);
	}

	:global(.notifications-badge) {
		flex-shrink: 0;
		padding-inline: 0.375rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.fine-print-6 {
		font-size: 0.75rem;
		line-height: 1.625;
		overflow-wrap: break-word;
		white-space: pre-wrap;
		color: var(--muted-foreground);
	}

	.fine-print-7 {
		margin-top: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	@media (width >= 40rem) {
		.fine-print-7 {
			display: none;
		}
	}

	.inline-box-11 {
		margin-top: 0.25rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	:global(.notifications-badge-2) {
		padding-inline: 0.375rem;
		padding-block: 0.125rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.part-10 {
		display: none;
		flex-shrink: 0;
		flex-direction: column;
		align-items: flex-end;
		justify-content: center;
		gap: 0.25rem;
	}

	@media (width >= 40rem) {
		.part-10 {
			display: flex;
		}
	}

	.fine-print-8 {
		text-align: right;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.notifications-cell) {
		display: flex;
		width: 100%;
		align-items: flex-start;
		gap: 0.75rem;
		border-radius: var(--radius-md);
		padding: 0.75rem;
		text-align: left;
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 200ms;
	}

	@media (hover: hover) {
		:global(.notifications-cell:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	@media (width >= 40rem) {
		:global(.notifications-cell) {
			gap: 1rem;
		}
	}

	@media (pointer: coarse) {
		:global(.notifications-cell:active) {
			background-color: var(--muted);
		}
	}

	:global(.notifications-cell-2) {
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	:global(.notifications-cell-3) {
		background-color: color-mix(in oklab, var(--info) 50%, transparent);
	}

	:global(.notifications-cell-3:is(.dark *)) {
		background-color: color-mix(in oklab, var(--info) 10%, transparent);
	}

	:global(.notifications-cell-4) {
		background-color: color-mix(in oklab, var(--success) 50%, transparent);
	}

	:global(.notifications-cell-4:is(.dark *)) {
		background-color: color-mix(in oklab, var(--success) 10%, transparent);
	}

	:global(.notifications-cell-5) {
		background-color: color-mix(in oklab, var(--destructive) 50%, transparent);
	}

	:global(.notifications-cell-5:is(.dark *)) {
		background-color: color-mix(in oklab, var(--destructive) 10%, transparent);
	}

	:global(.notifications-cell-6) {
		background-color: color-mix(in oklab, var(--warning) 50%, transparent);
	}

	:global(.notifications-cell-6:is(.dark *)) {
		background-color: color-mix(in oklab, var(--warning) 10%, transparent);
	}

	:global(.notifications-cell-7) {
		background-color: color-mix(in oklab, var(--muted) 20%, transparent);
	}

	:global(.notifications-cell-8) {
		background-color: var(--info);
		color: var(--info);
	}

	:global(.notifications-cell-8:is(.dark *)) {
		background-color: color-mix(in oklab, var(--info) 50%, transparent);
	}

	:global(.notifications-cell-9) {
		background-color: var(--success);
		color: var(--success);
	}

	:global(.notifications-cell-9:is(.dark *)) {
		background-color: color-mix(in oklab, var(--success) 50%, transparent);
	}

	:global(.notifications-cell-10) {
		background-color: var(--destructive);
		color: var(--destructive);
	}

	:global(.notifications-cell-10:is(.dark *)) {
		background-color: color-mix(in oklab, var(--destructive) 50%, transparent);
	}

	:global(.notifications-cell-11) {
		background-color: var(--warning);
		color: var(--warning);
	}

	:global(.notifications-cell-11:is(.dark *)) {
		background-color: color-mix(in oklab, var(--warning) 50%, transparent);
	}

	:global(.notifications-cell-12) {
		background-color: var(--muted);
		color: var(--muted-foreground);
	}

	.state {
		display: grid;
		gap: 1.5rem;
	}

	@media (width >= 64rem) {
		.state {
			grid-template-columns: 320px 1fr;
		}
	}
</style>
