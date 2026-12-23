<script lang="ts">
	interface Notification {
		type: 'HOPIUM' | 'TRANSFER' | 'RUG_PULL' | 'SYSTEM' | 'BATTLEPASS' | 'FRIEND' | 'DM';
		link?: string;
		isRead: boolean;
	}

	export let notification: Notification;
	export let isNew = false;

    function getNotificationColorClasses(type: string, isNew: boolean, isRead: boolean) {
        const base =
            'notifications-notification-item-cell';

		if (isNew) {
			return `${base} notifications-notification-item-cell-2`;
		}

		if (!isRead) {
			const colors = {
				HOPIUM: 'notifications-notification-item-cell-3',
				TRANSFER: 'notifications-notification-item-cell-4',
				RUG_PULL: 'notifications-notification-item-cell-5',
				SYSTEM: 'notifications-notification-item-cell-3',
				BATTLEPASS: 'notifications-notification-item-cell-6'
			};
			return `${base} ${colors[type as keyof typeof colors] || 'notifications-notification-item-cell-7'}`;
		}

		return base;
	}
</script>

{#if notification.link}
	<a
		href={notification.link}
		class={getNotificationColorClasses(notification.type, isNew, notification.isRead)}
	>
		<slot />
	</a>
{:else}
	<div class={getNotificationColorClasses(notification.type, isNew, notification.isRead)}>
		<slot />
	</div>
{/if}

<style>
	:global(.notifications-notification-item-cell) {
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
		:global(.notifications-notification-item-cell:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	@media (width >= 40rem) {
		:global(.notifications-notification-item-cell) {
			gap: 1rem;
		}
	}

	@media (pointer: coarse) {
		:global(.notifications-notification-item-cell:active) {
			background-color: var(--muted);
		}
	}

	:global(.notifications-notification-item-cell-2) {
		background-color: color-mix(in oklab, var(--primary) 10%, transparent);
	}

	:global(.notifications-notification-item-cell-3) {
		background-color: color-mix(in oklab, var(--info) 50%, transparent);
	}

	:global(.notifications-notification-item-cell-3:is(.dark *)) {
		background-color: color-mix(in oklab, var(--info) 10%, transparent);
	}

	:global(.notifications-notification-item-cell-4) {
		background-color: color-mix(in oklab, var(--success) 50%, transparent);
	}

	:global(.notifications-notification-item-cell-4:is(.dark *)) {
		background-color: color-mix(in oklab, var(--success) 10%, transparent);
	}

	:global(.notifications-notification-item-cell-5) {
		background-color: color-mix(in oklab, var(--destructive) 50%, transparent);
	}

	:global(.notifications-notification-item-cell-5:is(.dark *)) {
		background-color: color-mix(in oklab, var(--destructive) 10%, transparent);
	}

	:global(.notifications-notification-item-cell-6) {
		background-color: color-mix(in oklab, var(--warning) 50%, transparent);
	}

	:global(.notifications-notification-item-cell-6:is(.dark *)) {
		background-color: color-mix(in oklab, var(--warning) 10%, transparent);
	}

	:global(.notifications-notification-item-cell-7) {
		background-color: color-mix(in oklab, var(--muted) 20%, transparent);
	}
</style>
