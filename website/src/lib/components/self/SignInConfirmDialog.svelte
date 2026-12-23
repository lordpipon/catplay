<script lang="ts">
	import { translateText } from '$lib/i18n';
	import {
		Dialog,
		DialogContent,
		DialogHeader,
		DialogTitle,
		DialogDescription
	} from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import VerificationCodeInput from '$lib/components/self/VerificationCodeInput.svelte';
	import { client, signIn, signUp } from '$lib/auth-client';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import { m } from '$lib/paraglide/messages';
	import { toast } from 'svelte-sonner';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons';

	const DISPOSABLE_DOMAINS = new Set([
		'guerrillamail.com','tempmail.com','temp-mail.org','mailinator.com',
		'maildrop.cc','yopmail.com','trashmail.com','trashmail.net',
		'discard.email','sharklasers.com','guerrillamail.de',
		'guerrillamail.net','guerrillamail.org','tempail.com',
		'tempmailer.com','tempmailer.de','tempinbox.com',
		'getnada.com','fakeinbox.com','dispostable.com',
		'10minutemail.com','tempmailo.com','mailnesia.com',
		'mohmal.com','trashmail.me','temp-mail.io',
		'emailondeck.com','33mail.com','guerrillamailblock.com',
		'dropmail.me','discardmail.com','tempmail.net',
		'mailsac.com','mailsac.me','mailnull.com',
		'jetable.com','jetable.fr.nf','jetable.net',
		'spam4.me','spamgourmet.com','spamgourmet.net',
		'mailcatch.com','trashemail.de','wegwerfmail.de',
		'wegwerfmail.net','wegwerfmail.org','wegwerfemail.de',
		'zerobounce.net','kickmail.com','meltmail.com',
		'nospamthanks.info','mytempemail.com','mytempmail.com',
		'spoofmail.de','safetymail.info','filzmail.com',
		'rejectmail.com','spambox.us','spambox.info',
		'spamhole.com','spamcero.com','spamex.com',
		'freemails.cf','freemails.ga','freemails.ml',
		'emailspam.cf','emailspam.ga','emailspam.ml',
		'emailtemporanea.com','emailtemporario.com.br',
		'coldemail.info','mailsiphon.com','mailshell.com',
		'mailslite.com','notsharingmy.info','chacuo.net',
		'redpe.spacetechnology.co','tradermail.info'
	]);

	let { open = $bindable(false) } = $props<{
		open?: boolean;
	}>();

	type Stage = 'credentials' | 'verify' | 'reset' | 'twoFactor' | 'magicLink' | 'loginCode';
	type VerifyPurpose = 'email-verification' | 'sign-in';

	let mode = $state<'signin' | 'signup'>('signin');
	let stage = $state<Stage>('credentials');
	let verifyPurpose = $state<VerifyPurpose>('email-verification');
	let email = $state('');
	let magicLinkEmail = $state('');
	let username = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let otp = $state('');
	let twoFactorCode = $state('');
	let twoFactorEmailRequested = $state(false);
	let loginCode = $state('');
	let showPassword = $state(false);
	let loading = $state(false);
	let codeError = $state(false);
	let loginGateChecked = false;

	const callbackURL = $derived(`${page.url.pathname === '/settings' ? '/' : page.url.pathname}?signIn=1`);

	onMount(() => {
		const handler = () => {
			open = true;
			stage = 'twoFactor';
			twoFactorCode = '';
			twoFactorEmailRequested = false;
			codeError = false;
			toast.info(m.enter_your_two_factor_code_to());
		};
		window.addEventListener('catplay:two-factor-required', handler);

		return () => window.removeEventListener('catplay:two-factor-required', handler);
	});

	$effect(() => {
		if (loginGateChecked) return;
		if (!$USER_DATA || page.url.searchParams.get('signIn') !== '1') return;
		loginGateChecked = true;
		void requestLoginCode(true);
	});

	function resetToCredentials() {
		stage = 'credentials';
		otp = '';
		twoFactorCode = '';
		loginCode = '';
		twoFactorEmailRequested = false;
		codeError = false;
		loading = false;
	}

	function clearSignInParam() {
		const url = new URL(location.href);
		if (url.searchParams.has('signIn')) {
			url.searchParams.delete('signIn');
			history.replaceState(history.state, '', url.pathname + url.search + url.hash);
		}
	}

	function finish() {
		open = false;
		clearSignInParam();
		// Logging in from the settings page should return to the site, not park the user in settings.
		if (window.location.pathname === '/settings') {
			window.location.href = '/';
			return;
		}
		location.reload();
	}

	async function onGoogle() {
		await signIn.social({
			provider: 'google',
			callbackURL
		});
	}

	async function askForCode(purpose: VerifyPurpose) {
		const target = email.trim();
		if (!target) {
			toast.error(m.enter_your_email_first());
			return;
		}
		verifyPurpose = purpose;
		stage = 'verify';
		otp = '';
		codeError = false;
		loading = true;
		try {
			const res = await client.emailOtp.sendVerificationOtp({ email: target, type: purpose });
			if (res.error) throw new Error(res.error.message || m.could_not_send_code());
			toast.success(m.code_sent_to_target({ target }));
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_code()));
		} finally {
			loading = false;
		}
	}

	async function onEmailSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (!email.trim() || !password || loading) return;

		if (mode === 'signup' && password !== confirmPassword) {
			toast.error(m.passwords_do_not_match());
			return;
		}

		const domain = email.trim().split('@')[1]?.toLowerCase();
		if (mode === 'signup' && domain && DISPOSABLE_DOMAINS.has(domain)) {
			toast.error(m.please_use_a_real_email_address());
			return;
		}

		loading = true;
		try {
			if (mode === 'signup') {
				const res = await (signUp.email as any)({
					email: email.trim(),
					password,
					name: email.trim().split('@')[0],
					username: username.trim() || undefined,
					callbackURL
				});
				if (res.error) throw new Error(res.error.message || m.failed_to_create_account());
				verifyPurpose = 'email-verification';
				stage = 'verify';
				otp = '';
				toast.success(m.check_email_for_your_verification_code({ email: email.trim() }));
				return;
			}

			const identifier = email.trim();
			let signedIn: any;
			if (identifier.includes('@')) {
				signedIn = await signIn.email({
					email: identifier,
					password,
					callbackURL
				});
				if (signedIn.error) {
					const code = (signedIn.error as any)?.code;
					if (code === 'EMAIL_NOT_VERIFIED' || String(signedIn.error.message ?? '').toLowerCase().includes('verify')) {
						await askForCode('email-verification');
						return;
					}
					throw new Error(signedIn.error.message || m.invalid_email_or_password());
				}
			} else {
				const response = await fetch('/api/auth/sign-in-identifier', {
					method: 'POST',
					headers: { 'content-type': 'application/json' },
					body: JSON.stringify({ identifier, password, callbackURL })
				});
				const data = await response.json().catch(() => ({}));
				const authError = data?.error ?? data;
				if (!response.ok) {
					const code = authError?.code;
					if (code === 'EMAIL_NOT_VERIFIED' || String(authError?.message ?? '').toLowerCase().includes('verify')) {
						await askForCode('email-verification');
						return;
					}
					throw new Error(authError?.message || m.invalid_username_or_password());
				}
				signedIn = { data };
			}
			if (signedIn?.data?.twoFactorRedirect) {
				stage = 'twoFactor';
				toast.info(m.enter_your_two_factor_code_to());
				return;
			}
			finish();
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.something_went_wrong()));
		} finally {
			loading = false;
		}
	}

	async function verifyCode() {
		if (!otp.trim() || loading) return;
		loading = true;
		codeError = false;
		try {
			if (verifyPurpose === 'sign-in') {
				const res = await client.signIn.emailOtp({ email: email.trim(), otp: otp.trim() });
				if (res.error) throw new Error(res.error.message || m.invalid_code());
			} else {
				const res = await client.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
				if (res.error) throw new Error(res.error.message || m.invalid_code());
			}
			finish();
		} catch (err) {
			codeError = true;
			toast.error(translateText(err instanceof Error ? err.message : m.invalid_code()));
		} finally {
			loading = false;
		}
	}

	async function requestPasswordReset() {
		if (!email.trim()) {
			toast.error(m.enter_your_email_first());
			return;
		}
		loading = true;
		codeError = false;
		try {
			const res = await client.emailOtp.requestPasswordReset({ email: email.trim() });
			if (res.error) throw new Error(res.error.message || m.could_not_send_reset_code());
			stage = 'reset';
			otp = '';
			toast.success(m.reset_code_sent_to_email({ email: email.trim() }));
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_reset_code()));
		} finally {
			loading = false;
		}
	}

	async function resetPassword() {
		if (!otp.trim() || password.length < 8 || loading) return;
		if (password !== confirmPassword) {
			toast.error(m.passwords_dont_match());
			return;
		}
		loading = true;
		codeError = false;
		try {
			const res = await client.emailOtp.resetPassword({
				email: email.trim(),
				otp: otp.trim(),
				password
			});
			if (res.error) throw new Error(res.error.message || m.could_not_reset_password());
			toast.success(m.password_reset_signing_you_in());
			const signInRes = await signIn.email({ email: email.trim(), password, callbackURL });
			if (signInRes.error) {
				resetToCredentials();
				toast.success(m.password_reset_you_can_sign_in());
				return;
			}
			finish();
		} catch (err) {
			codeError = true;
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_reset_password()));
		} finally {
			loading = false;
		}
	}

	async function requestLoginCode(openOnRequired = false) {
		loading = true;
		codeError = false;
		try {
			const res = await fetch('/api/user/send-login-code', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' }
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(data.error || m.could_not_send_code());
			if (data.skipped) {
				if (openOnRequired) clearSignInParam();
				return;
			}
			if (openOnRequired) {
				open = true;
				stage = 'loginCode';
				loginCode = '';
			}
			toast.success(m.login_code_sent_to_your_email());
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_code()));
		} finally {
			loading = false;
		}
	}

	async function verifyLoginCode() {
		const code = loginCode.trim();
		if (code.length < 6 || loading) return;
		loading = true;
		codeError = false;
		try {
			const res = await fetch('/api/user/check-email-code', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ code, purpose: 'login' })
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(data.error || m.invalid_code());
			toast.success(m.login_confirmed());
			finish();
		} catch (err) {
			codeError = true;
			toast.error(translateText(err instanceof Error ? err.message : m.invalid_code()));
		} finally {
			loading = false;
		}
	}

	async function verifyTwoFactor() {
		const code = twoFactorCode.trim();
		if (code.length < 6 || loading) return;
		loading = true;
		codeError = false;
		try {
			const authenticator = await client.twoFactor.verifyTotp({ code });
			if (!authenticator.error) {
				finish();
				return;
			}
			if (twoFactorEmailRequested) {
				const emailed = await client.twoFactor.verifyOtp({ code });
				if (!emailed.error) {
					finish();
					return;
				}
				throw new Error(emailed.error.message || m.invalid_code());
			}
			throw new Error(authenticator.error.message || m.invalid_code());
		} catch (err) {
			codeError = true;
			toast.error(translateText(err instanceof Error ? err.message : m.invalid_code()));
		} finally {
			loading = false;
		}
	}

	async function emailTwoFactorCode() {
		loading = true;
		codeError = false;
		try {
			const res = await client.twoFactor.sendOtp();
			if (res.error) throw new Error(res.error.message || m.could_not_send_code());
			twoFactorEmailRequested = true;
			toast.success(m.two_factor_code_sent_to_your());
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_code()));
		} finally {
			loading = false;
		}
	}

	async function signInWithPasskey() {
		loading = true;
		try {
			const res = await client.signIn.passkey();
			if (res.error) throw new Error(res.error.message || m.passkey_sign_in_failed());
			finish();
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.passkey_sign_in_failed()));
		} finally {
			loading = false;
		}
	}

	function openMagicLinkPrompt() {
		magicLinkEmail = email.trim();
		stage = 'magicLink';
	}

	async function sendMagicLink() {
		const target = magicLinkEmail.trim();
		if (!target) {
			toast.error(m.enter_your_email_first());
			return;
		}
		loading = true;
		try {
			const res = await client.signIn.magicLink({ email: target, callbackURL });
			if (res.error) throw new Error(res.error.message || m.could_not_send_magic_link());
			toast.success(m.sign_in_link_sent_to_target({ target }));
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_magic_link()));
		} finally {
			loading = false;
		}
	}
</script>

<Dialog bind:open>
	<DialogContent class="dialog-content">
		<DialogHeader>
			<DialogTitle>{m.sign_in_to_catplay()}</DialogTitle>
			<DialogDescription>
				{#if stage === 'verify'}
					{m.enter_the_verification_code_we_sent({ email })}
				{:else if stage === 'reset'}
					{m.enter_the_reset_code_and_choose()}
				{:else if stage === 'twoFactor'}
					{twoFactorEmailRequested
						? m.enter_the_code_from_your_authenticator()
						: m.enter_the_code_from_your_authenticator_2()}
				{:else if stage === 'magicLink'}
					{m.enter_the_email_address_where_we()}
				{:else if stage === 'loginCode'}
					{m.enter_the_6_digit_code_we({ email: $USER_DATA?.email ?? m.your_email() })}
				{:else}
					{m.choose_a_service_to_sign_in()}
				{/if}
			</DialogDescription>
		</DialogHeader>

		{#if stage === 'credentials'}
			<div class="column-3">
				<form class="form" onsubmit={onEmailSubmit}>
					<div class="grid-box-2">
						<Button
							type="button"
							variant={mode === 'signin' ? 'default' : 'outline'}
							onclick={() => { mode = 'signin'; confirmPassword = ''; }}
						>
							{m.sign_in()}
						</Button>
						<Button
							type="button"
							variant={mode === 'signup' ? 'default' : 'outline'}
							onclick={() => { mode = 'signup'; confirmPassword = ''; }}
						>
							{m.create_account()}
						</Button>
					</div>
					<Input
						type="text"
						required
						placeholder={mode === 'signup' ? 'you@example.com' : m.username_example_com_or_username()}
						bind:value={email}
						autocomplete="username"
					/>
					{#if mode === 'signup'}
						<Input
							type="text"
							placeholder={m.username_optional_330_characters()}
							minlength={3}
							maxlength={30}
							bind:value={username}
							autocomplete="username"
						/>
					{/if}
					<div class="part-3">
						<Input
							type={showPassword ? 'text' : 'password'}
							required
							minlength={8}
							placeholder={m.password_mode({ mode: mode === 'signup' ? ` ${m.min_8_characters()}` : '' })}
							bind:value={password}
							autocomplete={mode === 'signup' ? 'new-password' : 'current-password'}
							class="sign-in-confirm-dialog-input"
						/>
						<button aria-label={showPassword ? m.hide_password() : m.show_password()}
							type="button"
							class="button-3"
							onclick={() => (showPassword = !showPassword)}
						>
							<HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} class="icon-16" />
						</button>
					</div>
					{#if mode === 'signup'}
						<div class="part-3">
							<Input
								type={showPassword ? 'text' : 'password'}
								required
								minlength={8}
								placeholder={m.confirm_password_2()}
								bind:value={confirmPassword}
								autocomplete="new-password"
								class="sign-in-confirm-dialog-input"
							/>
							<button aria-label={showPassword ? m.hide_password() : m.show_password()}
								type="button"
								class="button-3"
								onclick={() => (showPassword = !showPassword)}
							>
								<HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} class="icon-16" />
							</button>
						</div>
						{#if confirmPassword && password !== confirmPassword}
							<p class="copy-11">{m.passwords_do_not_match()}</p>
						{/if}
					{/if}
					<Button type="submit" disabled={loading || (mode === 'signup' && password !== confirmPassword)}>
						{loading ? m.please_wait() : mode === 'signup' ? m.create_account() : m.sign_in()}
					</Button>
				</form>

				{#if mode === 'signin'}
					<div class="inline-box-9">
						<button type="button" class="button-4" onclick={() => requestPasswordReset()}>
							{m.forgot_password()}
						</button>
					</div>
				{/if}

				<div class="inline-box-2">
					<div class="sized-3"></div>
					<span class="fine-print">{m.or()}</span>
					<div class="sized-3"></div>
				</div>

				<Button
					class="sign-in-confirm-dialog-button"
					variant="outline"
					onclick={() => onGoogle()}
				>
					<img
						class="icon-20"
						src="/google.svg"
						alt="Google"
					/>
					<span>{m.continue_with_google()}</span>
				</Button>

				{#if mode === 'signin'}
					<div class="grid-box-2">
						<Button variant="outline" size="sm" onclick={signInWithPasskey} disabled={loading}>
							{m.use_passkey()}
						</Button>
						<Button variant="outline" size="sm" onclick={openMagicLinkPrompt} disabled={loading}>
							{m.magic_link()}
						</Button>
					</div>
				{/if}

				<p class="fine-print-4">
					{m.by_continuing_you_agree_to_our()}
					<a href="/legal/terms" class="link-2">{m.terms_of_service()}</a>
					{m.and()}
					<a href="/legal/privacy" class="link-2"
						>{m.privacy_policy()}</a
					>
				</p>
			</div>
		{:else if stage === 'magicLink'}
			<div class="column-4">
				<Input
					type="email"
					required
					placeholder="you@example.com"
					bind:value={magicLinkEmail}
					autocomplete="email"
					onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && sendMagicLink()}
				/>
				<Button onclick={sendMagicLink} disabled={loading || !magicLinkEmail.trim()}>
					{m.send_magic_link()}
				</Button>
				<button type="button" class="button-5" onclick={resetToCredentials}>
					{m.back()}
				</button>
			</div>
		{:else if stage === 'verify'}
			<div class="column-4">
				<VerificationCodeInput bind:value={otp} error={codeError} ariaLabel={m.n_6_digit_code()} oncomplete={verifyCode} />
				<Button onclick={verifyCode} disabled={loading || otp.trim().length < 6}>{m.verify_code()}</Button>
				<div class="bar-7">
					<button
						type="button"
						class="button-4"
						onclick={() => askForCode(verifyPurpose)}
					>
						{m.resend_code()}
					</button>
					<button type="button" class="button-6" onclick={resetToCredentials}>
						{m.back()}
					</button>
				</div>
			</div>
		{:else if stage === 'reset'}
			<div class="column-4">
				<VerificationCodeInput bind:value={otp} error={codeError} ariaLabel={m.n_6_digit_reset_code()} oncomplete={resetPassword} />
				<div class="part-3">
					<Input
						type={showPassword ? 'text' : 'password'}
						placeholder={m.new_password_min_8_characters()}
						bind:value={password}
						class="sign-in-confirm-dialog-input"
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
				<div class="part-3">
					<Input
						type={showPassword ? 'text' : 'password'}
						placeholder={m.confirm_new_password()}
						bind:value={confirmPassword}
						class="sign-in-confirm-dialog-input"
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
				<Button
					onclick={resetPassword}
					disabled={loading || otp.trim().length < 6 || password.length < 8 || password !== confirmPassword}
				>
					{m.reset_password()}
				</Button>
				<div class="bar-7">
					<button type="button" class="button-4" onclick={requestPasswordReset}>
						{m.resend_code()}
					</button>
					<button type="button" class="button-6" onclick={resetToCredentials}>
						{m.back()}
					</button>
				</div>
			</div>
		{:else if stage === 'loginCode'}
			<div class="column-4">
				<VerificationCodeInput bind:value={loginCode} error={codeError} ariaLabel={m.n_6_digit_login_code()} oncomplete={verifyLoginCode} />
				<Button onclick={verifyLoginCode} disabled={loading || loginCode.trim().length < 6}>
					{m.verify()}
				</Button>
				<div class="bar-7">
					<button type="button" class="button-4" onclick={() => requestLoginCode()}>
						{m.resend_code()}
					</button>
					<button
						type="button"
						class="button-6"
						onclick={() => {
							void fetch('/api/auth/sign-out', { method: 'POST' }).finally(() => location.reload());
						}}
					>
						{m.back()}
					</button>
				</div>
			</div>
		{:else}
			<div class="column-4">
				<VerificationCodeInput
					bind:value={twoFactorCode}
					error={codeError}
					ariaLabel={m.authenticator_or_emailed_code()}
					oncomplete={verifyTwoFactor}
				/>
				<div class="inline-box-3">
					<Button
						class="part"
						onclick={verifyTwoFactor}
						disabled={loading || twoFactorCode.trim().length < 6}
					>
						{m.verify()}
					</Button>
					<Button variant="outline" onclick={emailTwoFactorCode} disabled={loading}>
						{m.email_me_a_code()}
					</Button>
				</div>
				<button type="button" class="button-5" onclick={resetToCredentials}>
					{m.back()}
				</button>
			</div>
		{/if}
	</DialogContent>
</Dialog>

<style>
	.column-3 {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		padding-block: 0.5rem;
	}

	.form {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	:global(.sign-in-confirm-dialog-input) {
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

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--destructive);
	}

	.inline-box-9 {
		display: flex;
		justify-content: flex-end;
		gap: 0.75rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.button-4 {
		cursor: pointer;
		color: var(--primary);
	}

	.sized-3 {
		height: 1px;
		flex: 1;
		background-color: var(--border);
	}

	:global(.sign-in-confirm-dialog-button) {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
	}

	.link-2 {
		color: var(--primary);
	}

	@media (hover: hover) {
		.link-2:hover {
			text-decoration-line: underline;
		}
	}

	.column-4 {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-block: 0.5rem;
	}

	.button-5 {
		cursor: pointer;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.bar-7 {
		display: flex;
		justify-content: space-between;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.button-6 {
		cursor: pointer;
		color: var(--muted-foreground);
	}
</style>
