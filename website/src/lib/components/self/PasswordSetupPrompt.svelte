<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import { translateText } from '$lib/i18n';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { toast } from 'svelte-sonner';
	import { USER_DATA } from '$lib/stores/user-data';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { LockIcon, Tick01Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons';

	const DISMISS_KEY = 'password-setup-dismissed-at';

	let open = $state(false);
	let password = $state('');
	let confirmPassword = $state('');
	let showPassword = $state(false);
	let saving = $state(false);
	let checked = $state(false);
	let attempted = $state(false);

	$effect(() => {
		if ($USER_DATA && !checked) {
			checked = true;
			checkSecurity();
		}
	});

	$effect(() => {
		if (!attempted) {
			attempted = true;
			checkSecurity();
		}
	});

	async function checkSecurity() {
		try {
			const res = await fetch('/api/user/security');
			if (!res.ok) return;
			const sec = await res.json();
			if (sec.googleLinked && !sec.hasPassword) {
				const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
				if (Date.now() - dismissedAt > 14 * 24 * 60 * 60 * 1000) {
					open = true;
				}
			}
		} catch {
			// ignore
		}
	}

	async function setPassword() {
		if (saving) return;
		if (password.length < 8) {
			toast.error(m.password_must_be_at_least_8());
			return;
		}
		if (password !== confirmPassword) {
			toast.error(m.passwords_dont_match());
			return;
		}
		saving = true;
		try {
			const res = await fetch('/api/user/set-password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ newPassword: password })
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(translateText(d.message || d.error || m.failed_to_set_password()));
				return;
			}
			localStorage.removeItem(DISMISS_KEY);
			open = false;
			password = '';
			confirmPassword = '';
			showPassword = false;
			toast.success(m.password_set_you_can_now_sign());
		} catch {
			toast.error(m.failed_to_set_password());
		} finally {
			saving = false;
		}
	}

	function dismiss() {
		localStorage.setItem(DISMISS_KEY, String(Date.now()));
		open = false;
	}
</script>

<Dialog.Root {open} onOpenChange={(v) => open = v}>
	<Dialog.Content class="password-setup-prompt-dialog-content">
		<Dialog.Header>
			<Dialog.Title class="inline-box">
				<HugeiconsIcon icon={LockIcon} class="password-setup-prompt-icon-20" />
				{m.add_a_password()}
			</Dialog.Title>
			<Dialog.Description>
				{m.you_signed_up_with_google_set()}
			</Dialog.Description>
		</Dialog.Header>
		<div class="stack-3">
			<div class="password-setup-prompt-stack">
				<Label for="psp-pass">{m.new_password()}</Label>
				<div class="part-3">
					<Input
						id="psp-pass"
						type={showPassword ? 'text' : 'password'}
						bind:value={password}
						placeholder={m.at_least_8_characters()}
						class="password-setup-prompt-input"
					/>
					<button
						type="button"
						class="button-3"
						onclick={() => (showPassword = !showPassword)}
						aria-label={showPassword ? m.hide_passwords() : m.show_passwords()}
					>
						<HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} class="icon-16" />
					</button>
				</div>
			</div>
			<div class="password-setup-prompt-stack">
				<Label for="psp-confirm">{m.confirm_password()}</Label>
				<div class="part-3">
					<Input
						id="psp-confirm"
						type={showPassword ? 'text' : 'password'}
						bind:value={confirmPassword}
						onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && setPassword()}
						placeholder={m.repeat_your_password()}
						class="password-setup-prompt-input"
					/>
					<button
						type="button"
						class="button-3"
						onclick={() => (showPassword = !showPassword)}
						aria-label={showPassword ? m.hide_passwords() : m.show_passwords()}
					>
						<HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} class="icon-16" />
					</button>
				</div>
			</div>
			<div class="inline-box-9">
				<Button class="part" onclick={setPassword} disabled={saving}>
					<HugeiconsIcon icon={Tick01Icon} class="" />
					{saving ? m.saving() : m.set_password()}
				</Button>
				<Button variant="ghost" onclick={dismiss}>{m.not_now()}</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>

<style>
	@media (width >= 40rem) {
		:global(.password-setup-prompt-dialog-content) {
			max-width: 24rem;
		}
	}

	:global(.password-setup-prompt-icon-20) {
		height: 1.25rem;
		width: 1.25rem;
		color: var(--primary);
	}

	:global(:where(.password-setup-prompt-stack > :not(:last-child))) {
		margin-bottom: 0.375rem;
	}

	:global(.password-setup-prompt-input) {
		padding-right: 2.5rem;
	}

	.button-3 {
		position: absolute;
		top: 50%;
		right: 0.75rem;
		translate: 0 -50%;
		color: var(--muted-foreground);
	}

	@media (hover: hover) {
		.button-3:hover {
			color: var(--foreground);
		}
	}

	.inline-box-9 {
		display: flex;
		gap: 0.5rem;
		padding-top: 0.25rem;
	}
</style>
