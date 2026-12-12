<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { browser } from '$app/environment';
	import { getPublicUrl, debounce } from '$lib/utils';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as Avatar from '$lib/components/ui/avatar';
	import * as Card from '$lib/components/ui/card';
	import { Slider } from '$lib/components/ui/slider';
	import { Switch } from '$lib/components/ui/switch';
	import { onMount, onDestroy } from 'svelte';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import {
		Tick01Icon,
		VolumeHighIcon,
		VolumeMute01Icon,
		Download01Icon,
		Delete01Icon,
		ArrowLeft01Icon,
		ArrowRight01Icon,
		Clock,
		Down,
		ViewIcon,
		ViewOffIcon
	} from '@hugeicons/core-free-icons';
	import * as Pagination from '$lib/components/ui/pagination';
	import { toast } from 'svelte-sonner';
	import { MAX_FILE_SIZE } from '$lib/data/constants';
	import { volumeSettings } from '$lib/stores/volume-settings';
	import { USER_DATA } from '$lib/stores/user-data';
	import * as Dialog from '$lib/components/ui/dialog';
	import { client } from '$lib/auth-client';
	import { ensurePushSubscription, disablePushNotifications, isPushSupported } from '$lib/push';
	import SEO from '$lib/components/self/SEO.svelte';
	import { haptic } from '$lib/stores/haptics';
	import { Select } from 'bits-ui';
	import { formatTimezone, timezoneList } from '$lib/utils/timezones';
	import { COUNTRIES, getCountry } from '$lib/data/countries';
	import qrcode from '$lib/qrcode-generator';

	const GENDER_OPTIONS = [
		{ value: '', label: 'Not set', icon: '—' },
		{ value: 'female', label: 'Female', icon: '♀' },
		{ value: 'male', label: 'Male', icon: '♂' },
		{ value: 'custom', label: 'Custom', icon: '✦' },
		{ value: 'prefer_not_to_say', label: 'Prefer not to say', icon: '—' }
	] as const;

	function initialGenderState(saved: string | null | undefined) {
		const value = (saved || '').trim();
		if (!value) return { choice: '', custom: '' };
		if (value === 'prefer_not_to_say') return { choice: 'prefer_not_to_say', custom: '' };
		if (value === 'female' || value === 'male') return { choice: value, custom: '' };
		return { choice: 'custom', custom: value };
	}

	let shouldSignIn = $state(false);
	let name = $state($USER_DATA?.name || '');
	let bio = $state($USER_DATA?.bio ?? '');
	let username = $state($USER_DATA?.username || '');
	let timezone = $state($USER_DATA?.timezone == null ? '' : $USER_DATA.timezone.toString());
	let country = $state($USER_DATA?.country || '');
	const _initialGender = initialGenderState($USER_DATA?.gender);
	let genderChoice = $state(_initialGender.choice);
	let customGender = $state(_initialGender.custom);
	console.log($USER_DATA);
	const initialUsername = $USER_DATA?.username || '';
	let avatarFile: FileList | undefined = $state(undefined);

	let previewUrl: string | null = $state(null);
	let currentAvatarUrl = $derived(previewUrl || getPublicUrl($USER_DATA?.image ?? null));

	let nameError = $state('');

	const genderValue = $derived(genderChoice === 'custom' ? customGender.trim() : genderChoice);

	let isDirty = $derived(
		name !== ($USER_DATA?.name || '') ||
			bio !== ($USER_DATA?.bio ?? '') ||
			username !== ($USER_DATA?.username || '') ||
			avatarFile !== undefined ||
			+timezone !== (($USER_DATA?.timezone == null ? '' : $USER_DATA.timezone.toString())) ||
			country !== ($USER_DATA?.country || '') ||
			genderValue !== ($USER_DATA?.gender || '')
	);

	let fileInput: HTMLInputElement | undefined = $state(undefined);

	let loading = $state(false);
	let usernameAvailable: boolean | null = $state(null);
	let checkingUsername = $state(false);
	let masterVolume = $state(($USER_DATA?.volumeMaster || 0) * 100);
	let isMuted = $state($USER_DATA?.volumeMuted || false);

	let deleteDialogOpen = $state(false);
	let deleteConfirmationText = $state('');
	let isDeleting = $state(false);
	let isDownloading = $state(false);
	let disableMentions = $state($USER_DATA?.disableMentions || false);
	let pushEnabled = $state(false);
	let pushSupported = $state(false);
	let pushLoading = $state(true);

	// Blocked users state
	let blockedUsers = $state<
		Array<{
			id: number;
			blockedId: number;
			username: string;
			name: string;
			image: string | null;
			createdAt: string;
		}>
	>([]);
	let blockedLoading = $state(false);
	let unblockingUser = $state<string | null>(null);
	let blockedPage = $state(1);
	const blockedPerPage = 10;
	let blockedTotalPages = $derived(Math.ceil(blockedUsers.length / blockedPerPage));
	let paginatedBlocked = $derived(
		blockedUsers.slice((blockedPage - 1) * blockedPerPage, blockedPage * blockedPerPage)
	);

	async function loadBlockedUsers() {
		blockedLoading = true;
		try {
			const res = await fetch('/api/settings/blocked');
			if (res.ok) {
				const data = await res.json();
				blockedUsers = data.blocks ?? [];
			} else {
				toast.error('Failed to load blocked users');
			}
		} catch {
			toast.error('Failed to load blocked users');
		}
		blockedLoading = false;
	}

	async function unblockUser(username: string) {
		unblockingUser = username;
		try {
			const res = await fetch(`/api/user/${username}/block`, { method: 'DELETE' });
			if (res.ok) {
				blockedUsers = blockedUsers.filter((b) => b.username !== username);
				toast.success(`Unblocked @${username}`);
			} else {
				toast.error('Failed to unblock user');
			}
		} catch {
			toast.error('Failed to unblock user');
		}
		unblockingUser = null;
	}

	function beforeUnloadHandler(e: BeforeUnloadEvent) {
		if (isDirty) {
			e.preventDefault();
		}
	}

	onMount(() => {
		window.addEventListener('beforeunload', beforeUnloadHandler);
		volumeSettings.setMaster($USER_DATA?.volumeMaster || 0);
		volumeSettings.setMuted($USER_DATA?.volumeMuted || false);
		loadBlockedUsers();
	});

	onDestroy(() => {
		window.removeEventListener('beforeunload', beforeUnloadHandler);
	});

	function handleAvatarClick() {
		fileInput?.click();
	}
	function handleAvatarChange(e: Event) {
		const f = (e.target as HTMLInputElement).files?.[0];
		if (f) {
			// Check file size
			if (f.size > MAX_FILE_SIZE) {
				toast.error('Profile picture must be smaller than 1MB');
				(e.target as HTMLInputElement).value = '';
				return;
			}

			// Check file type
			if (!f.type.startsWith('image/')) {
				toast.error('Please select a valid image file');
				(e.target as HTMLInputElement).value = '';
				return;
			}

			previewUrl = URL.createObjectURL(f);
			const files = (e.target as HTMLInputElement).files;
			if (files) avatarFile = files;
		}
	}

	const checkUsername = debounce(async (val: string) => {
		if (val.length < 3) return (usernameAvailable = null);
		checkingUsername = true;
		const res = await fetch(`/api/settings/check-username?username=${val}`);
		usernameAvailable = (await res.json()).available;
		checkingUsername = false;
	}, 500);

	$effect(() => {
		if (username !== initialUsername) checkUsername(username);
	});

	$effect(() => {
		validateName();
	});

	function validateName() {
		if (!name.trim()) {
			nameError = 'Display name is required.';
		} else if (name.trim().length < 2) {
			nameError = 'Display name must be at least 2 characters.';
		} else if (name.trim().length > 50) {
			nameError = 'Display name must be 50 characters or less.';
		} else {
			nameError = '';
		}
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();
		loading = true;

		try {
			const fd = new FormData();
			fd.append('name', name.trim());
			fd.append('bio', bio);
			fd.append('username', username);
			fd.append('timezone', timezone);
			fd.append('country', country);
			fd.append('gender', genderValue);
			if (avatarFile?.[0]) fd.append('avatar', avatarFile[0]);

			const res = await fetch('/api/settings', { method: 'POST', body: fd });

			if (res.ok) {
				const result = await res.json();
				await invalidateAll();
				if ($USER_DATA) {
					USER_DATA.update((u) =>
						u
							? {
									...u,
									image: result.imageKey ?? u.image,
									avatarUrl: result.imageKey ?? u.avatarUrl,
									name: result.name ?? u.name,
									bio: result.bio ?? u.bio,
									username: result.username ?? u.username,
									country: result.country ?? null,
									gender: result.gender ?? null
								}
							: u
					);
				}
				previewUrl = null;
				avatarFile = undefined;
				haptic.trigger('success');
				toast.success('Settings updated successfully!');
			} else {
				const result = await res.json();
				toast.error('Failed to update settings', {
					description: result.message || 'An error occurred while updating your settings'
				});
			}
		} catch (error) {
			toast.error('Failed to update settings', {
				description: 'An unexpected error occurred'
			});
		} finally {
			loading = false;
		}
	}

	const debouncedSaveVolume = debounce(async (settings: { master: number; muted: boolean }) => {
		try {
			const response = await fetch('/api/settings/volume', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(settings)
			});

			if (!response.ok) {
				throw new Error('Failed to save volume settings');
			}
		} catch (error) {
			console.error('Failed to save volume settings:', error);
			toast.error('Failed to save volume settings');
		}
	}, 500);

	async function saveVolumeToServer(settings: { master: number; muted: boolean }) {
		debouncedSaveVolume(settings);
	}

	async function toggleDisableMentions() {
		disableMentions = !disableMentions;
		haptic.trigger('light');
		try {
			const response = await fetch('/api/settings/mentions', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ disableMentions })
			});
			if (!response.ok) {
				disableMentions = !disableMentions;
				toast.error('Failed to update mention settings');
			}
		} catch {
			disableMentions = !disableMentions;
			toast.error('Failed to update mention settings');
		}
	}

	async function togglePush() {
		pushLoading = true;
		haptic.trigger('light');
		const next = !pushEnabled;
		try {
			if (next) {
				const ok = await ensurePushSubscription();
				if (!ok) {
					toast.error('Could not enable push notifications. Please allow notification permission.');
					return;
				}
				// Confirm the server actually recorded the subscription before
				// showing success (the toggle must not lie).
				const confirmed = await fetch('/api/push/status')
					.then((res) => (res.ok ? res.json() : null))
					.then((data) => !!(data && data.registered))
					.catch(() => false);
				if (!confirmed) {
					toast.error('Push permission granted but the server could not save the subscription. Try again.');
					return;
				}
			} else {
				await disablePushNotifications();
			}
			pushEnabled = next;
			toast.success(next ? 'Push notifications enabled' : 'Push notifications disabled');
		} catch (err) {
			console.error(err);
			toast.error('Failed to update push notification settings');
		} finally {
			pushLoading = false;
		}
	}

	function handleMasterVolumeChange(value: number) {
		masterVolume = value;
		const normalizedValue = value / 100;
		volumeSettings.setMaster(normalizedValue);
		saveVolumeToServer({ master: normalizedValue, muted: isMuted });
	}
	function toggleMute() {
		isMuted = !isMuted;
		haptic.trigger('light');
		volumeSettings.setMuted(isMuted);
		saveVolumeToServer({ master: masterVolume / 100, muted: isMuted });
	}

	type SecurityStatus = {
		email: string;
		hasPassword: boolean;
		googleLinked: boolean;
		twoFactorEnabled: boolean;
		emailCodeRequired: boolean;
		notifyPasswordChanges: boolean;
		notifyEmailChanges: boolean;
		notifyPasskeys: boolean;
		notifySignIns: boolean;
		canUnlinkGoogle: boolean;
	};
	let secStatus = $state<SecurityStatus | null>(null);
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
	let newEmail = $state('');
	let currentPassword = $state('');
	let emailCurrentPassword = $state('');
	let newPassword = $state('');
	let confirmNewPassword = $state('');
	let setPass1 = $state('');
	let setPass2 = $state('');
	let showPasswords = $state(false);
	let secBusy = $state(false);

	type PasskeyRow = {
		id: string;
		name?: string | null;
		createdAt?: string | Date | null;
		deviceType?: string | null;
	};
	let passkeys = $state<PasskeyRow[]>([]);
	let passkeyName = $state('');
	let totpUri = $state('');
	let totpQrDataUrl = $state('');
	let backupCodes = $state<string[]>([]);
	let twoFactorPassword = $state('');
	let twoFactorDisablePassword = $state('');
	let twoFactorBusy = $state(false);

	type SecurityToggle =
		| 'emailCodeRequired'
		| 'notifyPasswordChanges'
		| 'notifyEmailChanges'
		| 'notifyPasskeys'
		| 'notifySignIns';
	type DangerPurpose = 'password' | 'email' | 'delete';
	let dangerCodes = $state<Record<DangerPurpose, string>>({
		password: '',
		email: '',
		delete: ''
	});
	let sendingDangerCode = $state<DangerPurpose | null>(null);

	type CodePromptPurpose = 'password' | 'email' | 'disable2fa' | 'enable2fa';
	let codePromptOpen = $state(false);
	let codePromptPurpose = $state<CodePromptPurpose>('password');
	let codePromptValue = $state('');
	let codePromptError = $state(false);
	let codePromptBusy = $state(false);
	let twoFactorEmailRequested = $state(false);

	const codePromptTitle = $derived(
		codePromptPurpose === 'password'
			? 'Confirm password change'
			: codePromptPurpose === 'email'
				? 'Confirm email change'
				: codePromptPurpose === 'disable2fa'
					? 'Disable two-factor authentication'
					: 'Confirm authenticator code'
	);
	const codePromptDescription = $derived(
		codePromptPurpose === 'enable2fa'
			? 'Enter the 6-digit code from your authenticator app to finish setup.'
			: codePromptPurpose === 'disable2fa' || secStatus?.twoFactorEnabled
				? 'Enter a code from your authenticator app, or request an emailed code.'
				: 'Enter the 6-digit code sent to your email address.'
	);
	const codePromptConfirmLabel = $derived(
		codePromptPurpose === 'password'
			? 'Update Password'
			: codePromptPurpose === 'email'
				? 'Update Email'
				: codePromptPurpose === 'disable2fa'
					? 'Disable 2FA'
					: 'Confirm & Enable'
	);
	const codePromptAllowsEmail = $derived(codePromptPurpose !== 'enable2fa');
	const codePromptHint = $derived(
		codePromptPurpose === 'enable2fa'
			? 'Codes come from Google Authenticator, Authy, or another TOTP app.'
			: codePromptPurpose === 'disable2fa' || secStatus?.twoFactorEnabled
				? "Use your authenticator app, or request an email code if you can't access it."
				: `A code is sent to ${$USER_DATA?.email ?? 'your email address'}.`
	);

	async function loadSecurity() {
		try {
			const res = await fetch('/api/user/security');
			if (res.ok) secStatus = await res.json();
		} catch {
			// ignore
		}
		await loadPasskeys();
	}

	async function loadPasskeys() {
		try {
			const res = await client.passkey.listUserPasskeys();
			if (!res.error && Array.isArray(res.data)) passkeys = res.data as PasskeyRow[];
		} catch {
			// ignore
		}
	}

	async function updateSecuritySetting(field: SecurityToggle, value: boolean) {
		if (!secStatus) return;
		const previous = secStatus;
		secStatus = { ...secStatus, [field]: value };
		try {
			const res = await fetch('/api/user/security-settings', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ [field]: value })
			});
			const data = await res.json().catch(() => ({}));
			if (!res.ok) throw new Error(data.error || 'Could not save setting');
		} catch (err) {
			secStatus = previous;
			toast.error(err instanceof Error ? err.message : 'Could not save setting');
		}
	}

	async function sendDangerCode(purpose: DangerPurpose): Promise<boolean> {
		const target = secStatus?.email || $USER_DATA?.email;
		if (!target) {
			toast.error('No email address on this account');
			return false;
		}
		sendingDangerCode = purpose;
		try {
			const res = await client.emailOtp.sendVerificationOtp({
				email: target,
				type: 'email-verification'
			});
			if (res.error) throw new Error(res.error.message || 'Could not send code');
			toast.success(`Code sent to ${target}`);
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not send code');
			return false;
		} finally {
			sendingDangerCode = null;
		}
	}

	function openCodePrompt(purpose: CodePromptPurpose) {
		codePromptPurpose = purpose;
		codePromptValue = '';
		codePromptError = false;
		codePromptBusy = false;
		twoFactorEmailRequested = false;
		codePromptOpen = true;
	}

	function closeCodePrompt() {
		codePromptOpen = false;
		codePromptValue = '';
		codePromptError = false;
		codePromptBusy = false;
		twoFactorEmailRequested = false;
	}

	async function sendPromptCode() {
		if (codePromptBusy) return;
		codePromptBusy = true;
		codePromptError = false;
		try {
			if (codePromptPurpose === 'disable2fa') {
				const res = await client.twoFactor.sendOtp();
				if (res.error) throw new Error(res.error.message || 'Could not send code');
				twoFactorEmailRequested = true;
				toast.success('Two-factor code sent to your email.');
				return;
			}

			const purpose: DangerPurpose = codePromptPurpose === 'password' ? 'password' : 'email';
			await sendDangerCode(purpose);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not send code');
		} finally {
			codePromptBusy = false;
		}
	}

	async function confirmPromptCode() {
		if (codePromptBusy) return;
		const code = codePromptValue.trim();
		if (!/^\d{6}$/.test(code)) {
			codePromptError = true;
			toast.error('Enter the 6-digit code');
			return;
		}

		codePromptBusy = true;
		codePromptError = false;
		try {
			let ok = false;
			if (codePromptPurpose === 'password') ok = await changePassword(code);
			else if (codePromptPurpose === 'email') ok = await changeEmail(code);
			else if (codePromptPurpose === 'disable2fa') ok = await disableTwoFactor(code);
			else ok = await confirmTwoFactor(code);

			if (ok) closeCodePrompt();
			else codePromptError = true;
		} catch (err) {
			codePromptError = true;
			toast.error(err instanceof Error ? err.message : 'Could not verify code');
		} finally {
			codePromptBusy = false;
		}
	}

	async function addPasskey() {
		if (twoFactorBusy) return;
		twoFactorBusy = true;
		try {
			const res = await client.passkey.addPasskey({
				name: passkeyName.trim() || 'Catplay passkey',
				authenticatorAttachment: 'platform'
			});
			if (res.error) {
				toast.error(res.error.message || 'Could not add passkey');
				return;
			}
			toast.success('Passkey added');
			passkeyName = '';
			await loadPasskeys();
		} finally {
			twoFactorBusy = false;
		}
	}

	async function removePasskey(id: string) {
		if (!confirm('Remove this passkey? You will lose access if it is your only sign-in method.')) return;
		twoFactorBusy = true;
		try {
			const res = await client.passkey.deletePasskey({ id });
			if (res.error) {
				toast.error(res.error.message || 'Could not remove passkey');
				return;
			}
			toast.success('Passkey removed');
			await loadPasskeys();
		} finally {
			twoFactorBusy = false;
		}
	}

	function buildTotpQr(uri: string): string {
		if (!uri || typeof document === 'undefined') return '';
		try {
			const qr = qrcode(0, 'M');
			qr.addData(uri);
			qr.make();
			return qr.createDataURL(4, 4);
		} catch {
			return '';
		}
	}

	function totpSecretFromUri(uri: string): string {
		const match = uri.match(/[?&]secret=([^&]+)/);
		if (!match) return '';
		try {
			return decodeURIComponent(match[1]);
		} catch {
			return match[1];
		}
	}

	function totpAccountFromUri(uri: string): string {
		const raw = uri.split('?')[0]?.split('/').pop() ?? '';
		let decoded = raw;
		try {
			decoded = decodeURIComponent(raw);
		} catch {
			// keep raw value
		}
		const separator = decoded.indexOf(':');
		return separator >= 0 ? decoded.slice(separator + 1) : decoded;
	}

	function cancelTwoFactorSetup() {
		totpUri = '';
		totpQrDataUrl = '';
		backupCodes = [];
		twoFactorPassword = '';
		toast.success('2FA setup cancelled');
	}

	async function copyTotpSecret() {
		const secret = totpSecretFromUri(totpUri);
		if (!secret) return;
		try {
			await navigator.clipboard.writeText(secret);
			toast.success('Manual key copied');
		} catch {
			toast.error('Could not copy key');
		}
	}

	async function beginTwoFactor() {
		if (!twoFactorPassword) {
			toast.error('Enter your password to enable 2FA');
			return;
		}
		twoFactorBusy = true;
		try {
			const res = await client.twoFactor.enable({ password: twoFactorPassword });
			if (res.error) {
				toast.error(res.error.message || 'Could not start 2FA setup');
				return;
			}
			totpUri = String((res.data as any)?.totpURI ?? '');
			totpQrDataUrl = buildTotpQr(totpUri);
			backupCodes = Array.isArray((res.data as any)?.backupCodes) ? (res.data as any).backupCodes : [];
			toast.success('Scan the QR code or enter the manual key below, then confirm with a code.');
		} finally {
			twoFactorBusy = false;
		}
	}

	async function confirmTwoFactor(code: string): Promise<boolean> {
		twoFactorBusy = true;
		try {
			const res = await client.twoFactor.verifyTotp({ code });
			if (res.error) {
				toast.error(res.error.message || 'Invalid authenticator code');
				return false;
			}
			totpUri = '';
			totpQrDataUrl = '';
			backupCodes = [];
			twoFactorPassword = '';
			toast.success('Two-factor authentication enabled');
			await loadSecurity();
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not enable 2FA');
			return false;
		} finally {
			twoFactorBusy = false;
		}
	}

	async function disableTwoFactor(code: string): Promise<boolean> {
		if (!twoFactorDisablePassword) {
			toast.error('Enter your current password to disable 2FA');
			return false;
		}
		twoFactorBusy = true;
		try {
			const authenticator = await client.twoFactor.verifyTotp({ code });
			if (authenticator.error) {
				if (!twoFactorEmailRequested) {
					toast.error(authenticator.error.message || 'Invalid authenticator code');
					return false;
				}
				const emailed = await client.twoFactor.verifyOtp({ code });
				if (emailed.error) {
					toast.error(emailed.error.message || 'Invalid emailed code');
					return false;
				}
			}

			const res = await client.twoFactor.disable({ password: twoFactorDisablePassword });
			if (res.error) {
				toast.error(res.error.message || 'Could not disable 2FA');
				return false;
			}
			twoFactorDisablePassword = '';
			toast.success('Two-factor authentication disabled');
			await loadSecurity();
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not disable 2FA');
			return false;
		} finally {
			twoFactorBusy = false;
		}
	}

	async function setPasswordInline() {
		if (secBusy) return;
		if (setPass1.length < 8) {
			toast.error('Password must be at least 8 characters');
			return;
		}
		if (setPass1 !== setPass2) {
			toast.error("Passwords don't match");
			return;
		}
		secBusy = true;
		try {
			const res = await fetch('/api/user/set-password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ newPassword: setPass1 })
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(d.message || d.error || 'Failed to set password');
				return;
			}
			toast.success('Password set! You can now sign in with email too.');
			setPass1 = '';
			setPass2 = '';
			await loadSecurity();
		} finally {
			secBusy = false;
		}
	}

	async function changePassword(code: string): Promise<boolean> {
		if (secBusy) return false;
		if (newPassword.length < 8) {
			toast.error('Password must be at least 8 characters');
			return false;
		}
		if (newPassword !== confirmNewPassword) {
			toast.error("Passwords don't match");
			return false;
		}
		secBusy = true;
		try {
			const res = await fetch('/api/user/change-password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					currentPassword,
					newPassword,
					code
				})
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(d.message || d.error || 'Failed to change password');
				return false;
			}
			toast.success('Password changed!');
			currentPassword = '';
			newPassword = '';
			confirmNewPassword = '';
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to change password');
			return false;
		} finally {
			secBusy = false;
		}
	}

	async function changeEmail(code: string): Promise<boolean> {
		if (secBusy) return false;
		if (!emailCurrentPassword) {
			toast.error('Enter your current password');
			return false;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
			toast.error('Enter a valid email address');
			return false;
		}
		const domain = newEmail.split('@')[1]?.toLowerCase();
		if (domain && DISPOSABLE_DOMAINS.has(domain)) {
			toast.error('Please use a real email address');
			return false;
		}
		secBusy = true;
		try {
			const res = await fetch('/api/user/change-email', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					currentPassword: emailCurrentPassword,
					newEmail,
					code
				})
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(d.message || d.error || 'Failed to change email');
				return false;
			}
			toast.success(`Check ${newEmail} to confirm your new email address.`);
			newEmail = '';
			emailCurrentPassword = '';
			await loadSecurity();
			await invalidateAll();
			return true;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Failed to change email');
			return false;
		} finally {
			secBusy = false;
		}
	}

	async function linkGoogle() {
		try {
			await client.linkSocial({ provider: 'google', callbackURL: '/settings' });
		} catch {
			toast.error('Failed to start Google linking');
		}
	}

	async function unlinkGoogle() {
		if (!secStatus?.canUnlinkGoogle) return;
		if (!confirm('Unlink your Google account?')) return;
		secBusy = true;
		try {
			const res = await fetch('/api/auth/unlink-account', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ providerId: 'google' })
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(d.message || d.error || 'Failed to unlink Google');
				return;
			}
			toast.success('Google account unlinked');
			await loadSecurity();
		} finally {
			secBusy = false;
		}
	}

	onMount(() => {
		loadSecurity();

		if (isPushSupported()) {
			pushSupported = true;
			fetch('/api/push/status')
				.then((res) => (res.ok ? res.json() : null))
				.then((data) => {
					pushEnabled = !!(data && data.registered);
				})
				.catch(() => {})
				.finally(() => {
					pushLoading = false;
				});
		} else {
			pushLoading = false;
		}
	});

	async function downloadUserData() {
		isDownloading = true;
		try {
			const headResponse = await fetch('/api/settings/data-download', {
				method: 'HEAD'
			});

			if (!headResponse.ok) {
				throw new Error('Download service unavailable');
			}

			const contentLength = headResponse.headers.get('Content-Length');
			if (contentLength) {
				const sizeInMB = parseInt(contentLength) / (1024 * 1024);
				if (sizeInMB > 50) {
					const proceed = confirm(
						`Your data export is ${sizeInMB.toFixed(1)}MB. This may take a while to download. Continue?`
					);
					if (!proceed) {
						isDownloading = false;
						return;
					}
				}
			}

			const downloadUrl = '/api/settings/data-download';

			const downloadWindow = window.open(downloadUrl, '_blank');

			if (!downloadWindow || downloadWindow.closed) {
				const a = document.createElement('a');
				a.href = downloadUrl;
				a.style.display = 'none';
				a.target = '_blank';
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
			} else {
				setTimeout(() => {
					try {
						downloadWindow.close();
					} catch (e) {}
				}, 1000);
			}

			toast.success('Your data download has started');
		} catch (error) {
			console.error('Download error:', error);
			toast.error('Failed to start data download: ' + (error as Error).message);
		} finally {
			isDownloading = false;
		}
	}

	async function deleteAccount() {
		if (deleteConfirmationText !== 'DELETE MY ACCOUNT') {
			haptic.trigger('error');
			toast.error('Please type "DELETE MY ACCOUNT" to confirm');
			return;
		}
		if (!/^\d{6}$/.test(dangerCodes.delete.trim())) {
			haptic.trigger('error');
			toast.error('Enter the 6-digit code sent to your email');
			return;
		}

		isDeleting = true;
		try {
			const response = await fetch('/api/settings/delete-account', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					confirmationText: deleteConfirmationText,
					code: dangerCodes.delete.trim()
				})
			});

			const result = await response.json();

			if (!response.ok) {
				if (response.status === 409) {
					toast.error('Account deletion already scheduled', {
						description: 'You have already requested account deletion. Contact support to cancel.'
					});
				} else {
					throw new Error(result.message || 'Failed to delete account');
				}
			} else {
				toast.success('Account deletion scheduled successfully', {
					description: result.message
				});
			}
		} catch (error: any) {
			console.error('Delete account error:', error);
			toast.error('Failed to delete account: ' + error.message);
		} finally {
			isDeleting = false;
			deleteDialogOpen = false;
			deleteConfirmationText = '';
			dangerCodes.delete = '';
		}
	}
</script>

<SEO
	title="Settings - Catplay"
	description="Manage your Catplay account settings, profile information, audio preferences, and privacy options."
	keywords="game account settings, profile settings game, privacy settings, audio settings game"
/>

<div class="container mx-auto max-w-2xl p-6">
	<h1 class="mb-6 text-2xl font-bold">Settings</h1>

	{#if !$USER_DATA}
		<div class="flex h-96 items-center justify-center">
			<div class="text-center">
				<div class="text-muted-foreground mb-4 text-xl">
					You need to be logged in to view your settings
				</div>
				<Button onclick={() => (shouldSignIn = true)}>Sign In</Button>
			</div>
		</div>
	{:else}
		<div class="space-y-6">
			<Card.Root>
				<Card.Header>
					<Card.Title>Profile Settings</Card.Title>
					<Card.Description>Update your profile information</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="mb-6 flex items-center gap-4">
						<div
							class="group relative cursor-pointer"
							role="button"
							tabindex="0"
							onclick={handleAvatarClick}
							onkeydown={(e) => e.key === 'Enter' && handleAvatarClick()}
						>
							<Avatar.Root class="size-20">
								<Avatar.Image src={currentAvatarUrl} alt={name} />
								<Avatar.Fallback>?</Avatar.Fallback>
							</Avatar.Root>
							<div
								class="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
							>
								<span class="text-xs text-white">Change</span>
							</div>
						</div>
						<div>
							<h3 class="text-lg font-semibold">{name}</h3>
							<p class="text-muted-foreground text-sm">@{username}</p>
						</div>
					</div>

					<input
						type="file"
						accept="image/*"
						class="hidden"
						bind:this={fileInput}
						onchange={handleAvatarChange}
					/>

					<form onsubmit={handleSubmit} class="space-y-4">
						<div class="space-y-2">
							<Label for="name">Display Name</Label>
							<Input
								id="name"
								bind:value={name}
								required
								class={nameError ? 'border-destructive' : ''}
							/>
							{#if nameError}
								<p class="text-destructive text-sm">{nameError}</p>
							{/if}
						</div>

						<div class="space-y-2">
							<Label for="username">Username</Label>
							<div class="relative">
								<span class="text-muted-foreground absolute top-4 left-3 -translate-y-1/2 transform"
									>@</span
								>
								<Input
									id="username"
									bind:value={username}
									required
									pattern={'^[a-zA-Z0-9_]{3,30}$'}
									class="pl-8"
								/>
								<div class="absolute top-1.5 right-3">
									{#if checkingUsername}
										<span class="text-muted-foreground text-sm">Checking…</span>
									{:else if username !== initialUsername}
										{#if usernameAvailable}
											<HugeiconsIcon icon={Tick01Icon} class="text-success" />
										{:else}
											<span class="text-destructive text-sm">Taken</span>
										{/if}
									{/if}
								</div>
							</div>
							<p class="text-muted-foreground text-xs">
								Only letters, numbers, underscores. 3–30 characters.
							</p>
						</div>

						<div class="space-y-2">
							<Label for="bio">Bio</Label>
							<Textarea id="bio" bind:value={bio} rows={4} placeholder="Tell us about yourself" />
						</div>

						<div class="grid gap-4 sm:grid-cols-2">
							<div class="space-y-2">
								<Label>Country</Label>
								<Select.Root type="single" value={country} onValueChange={(v) => (country = v)}>
									<Select.Trigger
										class="border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
									>
										<span class="truncate">
											{#if country}
												{@const c = getCountry(country)}
												{c ? `${c.flag} ${c.name}` : 'Select country'}
											{:else}
												Not set
											{/if}
										</span>
										<HugeiconsIcon icon={Down} class="h-4 w-4 shrink-0" />
									</Select.Trigger>
									<Select.Content
										class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-72 min-w-[8rem] origin-(--bits-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1"
									>
										<Select.Group>
											<Select.Item value="" label="Not set" class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
												<span class="text-muted-foreground inline-flex w-5 justify-center text-xs">—</span>
												<span>Not set</span>
											</Select.Item>
											{#each COUNTRIES as c (c.code)}
												<Select.Item value={c.code} label={`${c.flag} ${c.name}`} class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
													<span class="inline-flex w-5 justify-center text-base leading-none">{c.flag}</span>
													<span class="truncate">{c.name}</span>
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="space-y-2">
								<Label>Gender</Label>
								<Select.Root type="single" value={genderChoice} onValueChange={(v) => (genderChoice = v)}>
									<Select.Trigger
										class="border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
									>
										{@const selectedGender = GENDER_OPTIONS.find((o) => o.value === genderChoice)}
										<span class="inline-flex items-center gap-2 truncate">
											<span class="text-muted-foreground inline-flex w-4 justify-center text-xs">{selectedGender?.icon ?? '—'}</span>
											<span class="truncate">{selectedGender?.label ?? 'Not set'}</span>
										</span>
										<HugeiconsIcon icon={Down} class="h-4 w-4 shrink-0" />
									</Select.Trigger>
									<Select.Content
										class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-(--bits-select-content-available-height) min-w-[8rem] origin-(--bits-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1"
									>
										<Select.Group>
											{#each GENDER_OPTIONS as opt (opt.value)}
												<Select.Item value={opt.value} label={opt.label} class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
													<span class="text-muted-foreground inline-flex w-4 justify-center text-xs">{opt.icon}</span>
													<span>{opt.label}</span>
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
								{#if genderChoice === 'custom'}
									<Input
										placeholder="Enter your gender"
										bind:value={customGender}
										maxlength={30}
									/>
								{/if}
							</div>
						</div>

						<div class="space-y-2">
							<Label for="bio">Timezone</Label>
							<Select.Root
								type="single"
								bind:value={timezone}
								onValueChange={(v) => (timezone = v)}
							>
								<Select.Trigger
									class="border-input data-[placeholder]:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
								>
									{timezone === '' ? 'None' : formatTimezone(+timezone)}
									<HugeiconsIcon icon={Down} class="h-4 w-4" />
								</Select.Trigger>
								<Select.Content
									class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 relative z-50 max-h-72 min-w-[8rem] origin-(--bits-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1"
								>
									<Select.Group>
										<Select.Item value="" label="None" class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
											<HugeiconsIcon icon={Clock} class="text-muted-foreground h-4 w-4" />
											<span>None</span>
										</Select.Item>
										{#each timezoneList as timezone}
											<Select.Item value={timezone.toString()} label={formatTimezone(timezone)} class="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground">
												<HugeiconsIcon icon={Clock} class="text-muted-foreground h-4 w-4" />
												<span>{formatTimezone(timezone)}</span>
											</Select.Item>
										{/each}
									</Select.Group>
								</Select.Content>
							</Select.Root>
						</div>

						<Button type="submit" disabled={loading || !isDirty || !!nameError}>
							{loading ? 'Saving…' : 'Save Changes'}
						</Button>
					</form>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Audio Settings</Card.Title>
					<Card.Description>Adjust volume for game sounds</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="space-y-3">
						<div class="flex items-center justify-between">
							<Label class="text-base font-medium">Volume</Label>
							<div class="flex items-center gap-2">
								<Button variant="ghost" size="sm" onclick={toggleMute} class="h-8 w-8 p-0">
									{#if isMuted}
										<HugeiconsIcon icon={VolumeMute01Icon} class="h-4 w-4" />
									{:else}
										<HugeiconsIcon icon={VolumeHighIcon} class="h-4 w-4" />
									{/if}
								</Button>
								<span class="text-muted-foreground w-10 text-right text-sm"
									>{Math.round(masterVolume)}%</span
								>
							</div>
						</div>
						{#if browser}
							<Slider
								type="single"
								value={masterVolume}
								onValueChange={handleMasterVolumeChange}
								max={100}
								step={1}
								disabled={isMuted}
							/>
						{:else}
							<!-- Fallback slider for SSR -->
							<div class="relative flex w-full touch-none items-center select-none">
								<div class="bg-secondary relative h-2 w-full grow overflow-hidden rounded-full">
									<div
										class="bg-primary absolute h-full transition-all"
										style="width: {masterVolume}%"
									></div>
								</div>
							</div>
						{/if}
						<p class="text-muted-foreground text-xs">
							Controls all game sounds including effects and background audio
						</p>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Notification Settings</Card.Title>
					<Card.Description>Control how you receive notifications</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="flex items-center justify-between rounded-lg border p-4">
						<div class="space-y-1">
							<h4 class="text-sm font-medium">Mentions</h4>
							<p class="text-muted-foreground text-xs">
								Receive notifications when someone @mentions you in comments
							</p>
						</div>
						<Switch checked={!disableMentions} onCheckedChange={toggleDisableMentions} />
					</div>
					{#if pushSupported}
						<div class="flex items-center justify-between rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Push Notifications</h4>
								<p class="text-muted-foreground text-xs">
									Get notified about rug pulls, friend requests, battlepass rewards and updates
								</p>
							</div>
							<Switch checked={pushEnabled} onCheckedChange={togglePush} />
						</div>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Emails</Card.Title>
					<Card.Description>
						Choose which account activity sends you an email, and add a code step after sign-in.
					</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-3">
					{#if secStatus}
						<div class="flex items-center justify-between gap-4 rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Password changes</h4>
								<p class="text-muted-foreground text-xs">Email me when this password is changed.</p>
							</div>
							<Switch
								checked={secStatus.notifyPasswordChanges}
								onCheckedChange={(value) => updateSecuritySetting('notifyPasswordChanges', value)}
							/>
						</div>
						<div class="flex items-center justify-between gap-4 rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Email changes</h4>
								<p class="text-muted-foreground text-xs">Email me when my account email is changed.</p>
							</div>
							<Switch
								checked={secStatus.notifyEmailChanges}
								onCheckedChange={(value) => updateSecuritySetting('notifyEmailChanges', value)}
							/>
						</div>
						<div class="flex items-center justify-between gap-4 rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Added/Removed passkeys</h4>
								<p class="text-muted-foreground text-xs">Email me when a passkey is added or removed.</p>
							</div>
							<Switch
								checked={secStatus.notifyPasskeys}
								onCheckedChange={(value) => updateSecuritySetting('notifyPasskeys', value)}
							/>
						</div>
						<div class="flex items-center justify-between gap-4 rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Sign ins</h4>
								<p class="text-muted-foreground text-xs">Email me when this account signs in.</p>
							</div>
							<Switch
								checked={secStatus.notifySignIns}
								onCheckedChange={(value) => updateSecuritySetting('notifySignIns', value)}
							/>
						</div>
						<div class="flex items-center justify-between gap-4 rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Require email code after login</h4>
								<p class="text-muted-foreground text-xs">
									Add an emailed 6-digit code after sign-in. Applies to password and Google sign-ins
									when an authenticator app is not enabled.
								</p>
							</div>
							<Switch
								checked={secStatus.emailCodeRequired}
								disabled={secStatus.twoFactorEnabled}
								onCheckedChange={(value) => updateSecuritySetting('emailCodeRequired', value)}
							/>
						</div>
						{#if secStatus.twoFactorEnabled}
							<p class="text-muted-foreground text-xs">
								An authenticator app is enabled, so sign-ins already require a code.
							</p>
						{/if}
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Blocked Users</Card.Title>
					<Card.Description
						>Users you've blocked won't appear in comments and can't send you notifications</Card.Description
					>
				</Card.Header>
				<Card.Content class="space-y-2">
					{#if blockedLoading}
						<p class="text-muted-foreground text-sm">Loading...</p>
					{:else if blockedUsers.length === 0}
						<p class="text-muted-foreground text-sm">You haven't blocked anyone.</p>
					{:else}
						{#each paginatedBlocked as blocked}
							<div class="flex items-center justify-between rounded-lg border p-3">
								<div class="flex items-center gap-3">
									<a href="/user/{blocked.username}" class="font-medium hover:underline"
										>@{blocked.username}</a
									>
								</div>
								<Button
									variant="outline"
									size="sm"
									onclick={() => unblockUser(blocked.username)}
									disabled={unblockingUser === blocked.username}
								>
									{unblockingUser === blocked.username ? 'Unblocking...' : 'Unblock'}
								</Button>
							</div>
						{/each}
						{#if blockedTotalPages > 1}
							<div class="mt-4 flex justify-center">
								<Pagination.Root
									count={blockedUsers.length}
									perPage={blockedPerPage}
									siblingCount={1}
									page={blockedPage}
									onPageChange={(page) => {
										blockedPage = page;
									}}
								>
									{#snippet children({ pages, currentPage: paginationCurrentPage })}
										<Pagination.Content>
											<Pagination.Item>
												<Pagination.PrevButton>
													<HugeiconsIcon icon={ArrowLeft01Icon} class="h-4 w-4" />
												</Pagination.PrevButton>
											</Pagination.Item>
											{#each pages as page (page.key)}
												{#if page.type === 'ellipsis'}
													<Pagination.Item>
														<Pagination.Ellipsis />
													</Pagination.Item>
												{:else}
													<Pagination.Item>
														<Pagination.Link {page} isActive={paginationCurrentPage === page.value}>
															{page.value}
														</Pagination.Link>
													</Pagination.Item>
												{/if}
											{/each}
											<Pagination.Item>
												<Pagination.NextButton>
													<HugeiconsIcon icon={ArrowRight01Icon} class="h-4 w-4" />
												</Pagination.NextButton>
											</Pagination.Item>
										</Pagination.Content>
									{/snippet}
								</Pagination.Root>
							</div>
						{/if}
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Account &amp; Security</Card.Title>
					<Card.Description>Manage your password, email, and sign-in methods</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<!-- Sign-in methods -->
					<div class="flex items-center justify-between rounded-lg border p-4">
						<div class="space-y-1">
							<h4 class="text-sm font-medium">Sign-in Methods</h4>
							<p class="text-muted-foreground text-xs flex items-center gap-2 flex-wrap">
								{#if secStatus?.hasPassword}
									<span class="inline-flex items-center gap-1"><HugeiconsIcon icon={Tick01Icon} class="h-3.5 w-3.5 text-green-500" />Email &amp; Password</span>
								{:else}
									<span class="text-muted-foreground">No password set</span>
								{/if}
								<span class="opacity-40">·</span>
								{#if secStatus?.googleLinked}
									<span class="inline-flex items-center gap-1"><HugeiconsIcon icon={Tick01Icon} class="h-3.5 w-3.5 text-green-500" />Google</span>
								{:else}
									<span class="text-muted-foreground">Google not linked</span>
								{/if}
							</p>
						</div>
						{#if secStatus && !secStatus.googleLinked}
							<Button variant="outline" size="sm" onclick={linkGoogle} disabled={secBusy} class="ml-4">
								Link Google
							</Button>
						{:else if secStatus?.googleLinked && secStatus.canUnlinkGoogle}
							<Button variant="outline" size="sm" onclick={unlinkGoogle} disabled={secBusy} class="ml-4">
								Unlink Google
							</Button>
						{/if}
					</div>

					<!-- Set password (no password yet) -->
					{#if secStatus && !secStatus.hasPassword}
						<div class="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 space-y-3">
							<h4 class="text-sm font-medium text-amber-500">Set a Password</h4>
							<p class="text-muted-foreground text-xs">
								Set a password so you can also sign in with your email address.
							</p>
							<div class="grid gap-2 sm:grid-cols-2">
								<div class="relative">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder="New password (min 8 chars)"
										bind:value={setPass1}
										class="pr-10"
									/>
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
										tabindex={-1}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
									</button>
								</div>
								<div class="relative">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder="Confirm password"
										bind:value={setPass2}
										onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && setPasswordInline()}
										class="pr-10"
									/>
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
										tabindex={-1}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
									</button>
								</div>
							</div>
							<Button size="sm" onclick={setPasswordInline} disabled={secBusy}>Set Password</Button>
						</div>
					{:else if secStatus?.hasPassword}
						<!-- Change password -->
						<div class="rounded-lg border p-4 space-y-3">
							<h4 class="text-sm font-medium">Change Password</h4>
							<div class="grid gap-2 sm:grid-cols-3">
								<div class="relative">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder="Current password"
										bind:value={currentPassword}
										class="pr-10"
									/>
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
										tabindex={-1}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
									</button>
								</div>
								<div class="relative">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder="New password"
										bind:value={newPassword}
										class="pr-10"
									/>
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
										tabindex={-1}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
									</button>
								</div>
								<div class="relative">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder="Confirm new password"
										bind:value={confirmNewPassword}
										onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && openCodePrompt('password')}
										class="pr-10"
									/>
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
										tabindex={-1}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
									</button>
								</div>
							</div>
							<Button
								size="sm"
								onclick={() => openCodePrompt('password')}
								disabled={secBusy ||
									!currentPassword ||
									newPassword.length < 8 ||
									newPassword !== confirmNewPassword}
							>
								Continue
							</Button>
						</div>
					{/if}

					<!-- Change email -->
					<div class="rounded-lg border p-4 space-y-3">
						<h4 class="text-sm font-medium">Change Email</h4>
						<p class="text-muted-foreground text-xs">Current email: {$USER_DATA?.email}</p>
						<div class="grid gap-2 sm:grid-cols-2">
							<div class="relative">
								<Input
									type={showPasswords ? 'text' : 'password'}
									placeholder="Current password"
									bind:value={emailCurrentPassword}
									class="pr-10"
								/>
								<button
									type="button"
									class="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2"
									onclick={() => (showPasswords = !showPasswords)}
									aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
									tabindex={-1}
								>
									<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="h-4 w-4" />
								</button>
							</div>
							<Input type="email" placeholder="New email address" bind:value={newEmail} />
						</div>
						<Button
							size="sm"
							onclick={() => openCodePrompt('email')}
							disabled={secBusy || !emailCurrentPassword || !newEmail}
						>
							Continue
						</Button>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Passkeys &amp; Two-Factor</Card.Title>
					<Card.Description>Add passwordless sign-in and protect your account with an authenticator</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="rounded-lg border p-4 space-y-3">
						<h4 class="text-sm font-medium">Passkeys</h4>
						<p class="text-muted-foreground text-xs">
							Passkeys let you sign in with your device's fingerprint, face, or PIN. No code needed.
						</p>
						{#if passkeys.length}
							<div class="space-y-2">
								{#each passkeys as passkey (passkey.id)}
									<div class="flex items-center justify-between rounded-md border px-3 py-2">
										<div class="min-w-0">
											<p class="truncate text-sm font-medium">{passkey.name || 'Unnamed passkey'}</p>
											<p class="text-muted-foreground text-xs">
												{passkey.deviceType || 'Device'}
												{#if passkey.createdAt} · {new Date(passkey.createdAt).toLocaleDateString()}{/if}
											</p>
										</div>
										<Button
											variant="ghost"
											size="sm"
											onclick={() => removePasskey(passkey.id)}
											disabled={twoFactorBusy}
										>
											Remove
										</Button>
									</div>
								{/each}
							</div>
						{:else}
							<p class="text-muted-foreground text-xs">No passkeys added yet.</p>
						{/if}
						<div class="flex gap-2">
							<Input
								placeholder="Passkey name (optional)"
								bind:value={passkeyName}
								onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && addPasskey()}
							/>
							<Button size="sm" onclick={addPasskey} disabled={twoFactorBusy}>Add Passkey</Button>
						</div>
					</div>

					<div class="rounded-lg border p-4 space-y-3">
						<h4 class="text-sm font-medium">Authenticator App (TOTP)</h4>
						{#if secStatus?.twoFactorEnabled}
							<p class="text-muted-foreground text-xs">
								Enter your current password, then confirm with your authenticator app or an emailed code.
							</p>
							<div class="space-y-2">
								<Input
									type="password"
									placeholder="Current password"
									bind:value={twoFactorDisablePassword}
								/>
								<Button
									variant="outline"
									size="sm"
									onclick={() => openCodePrompt('disable2fa')}
									disabled={twoFactorBusy || !twoFactorDisablePassword}
								>
									Continue
								</Button>
							</div>
						{:else}
							<p class="text-muted-foreground text-xs">
								Requires a password. Set one above if you only use Google sign-in.
							</p>
							<div class="flex gap-2">
								<Input
									type="password"
									placeholder="Current password"
									bind:value={twoFactorPassword}
								/>
								<Button
									size="sm"
									onclick={beginTwoFactor}
									disabled={twoFactorBusy || !secStatus?.hasPassword || !twoFactorPassword}
								>
									Set Up 2FA
								</Button>
							</div>
							{#if totpUri}
								<div class="space-y-2 rounded-md bg-muted/40 p-3">
									{#if totpQrDataUrl}
										<div class="flex justify-center">
											<img
												src={totpQrDataUrl}
												alt="Scan this QR code with your authenticator app"
												class="bg-background h-40 w-40 rounded-md p-2"
											/>
										</div>
										<p class="text-muted-foreground text-center text-xs">
											Scan with your phone, or enter the manual key below.
										</p>
									{:else}
										<p class="text-xs font-medium">Enter the manual key in your authenticator app:</p>
									{/if}
									<div class="space-y-1">
										<p class="text-xs font-medium">
											Manual setup key{totpAccountFromUri(totpUri)
												? ` for ${totpAccountFromUri(totpUri)}`
												: ''}
										</p>
										<div class="flex gap-2">
											<Input value={totpSecretFromUri(totpUri)} readonly />
											<Button
												variant="outline"
												size="sm"
												onclick={copyTotpSecret}
												disabled={!totpSecretFromUri(totpUri)}
											>
												Copy
											</Button>
										</div>
										<p class="text-muted-foreground text-xs">
											Works with Google Authenticator, Authy, and other TOTP apps.
										</p>
									</div>
									<div class="flex gap-2">
										<Button
											size="sm"
											onclick={() => openCodePrompt('enable2fa')}
											disabled={twoFactorBusy}
										>
											Continue
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onclick={cancelTwoFactorSetup}
											disabled={twoFactorBusy}
										>
											Cancel
										</Button>
									</div>
									{#if backupCodes.length}
										<div class="space-y-1">
											<p class="text-xs font-medium">Save your backup codes:</p>
											<div class="flex flex-wrap gap-1">
												{#each backupCodes as code}
													<code class="bg-background rounded border px-2 py-1 text-xs">{code}</code>
												{/each}
											</div>
										</div>
									{/if}
								</div>
							{/if}
						{/if}
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>Data & Privacy</Card.Title>
					<Card.Description>Manage your personal data and account</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="space-y-4">
						<div class="flex items-center justify-between rounded-lg border p-4">
							<div class="space-y-1">
								<h4 class="text-sm font-medium">Download Your Data</h4>
								<p class="text-muted-foreground text-xs">
									Export a complete copy of your account data including transactions, bets, and
									profile information.
								</p>
							</div>
							<Button
								variant="outline"
								size="sm"
								onclick={downloadUserData}
								disabled={isDownloading}
								class="ml-4"
							>
								<HugeiconsIcon icon={Download01Icon} class="h-4 w-4" />
								{isDownloading ? 'Downloading...' : 'Download Data'}
							</Button>
						</div>

						<div
							class="border-destructive/20 bg-destructive/5 flex items-center justify-between rounded-lg border p-4"
						>
							<div class="space-y-1">
								<h4 class="text-destructive text-sm font-medium">Delete Account</h4>
								<p class="text-muted-foreground text-xs">
									Schedule your account for permanent deletion. This will anonymize your data while
									preserving transaction records for compliance.
								</p>
							</div>
							<Button
								variant="destructive"
								size="sm"
								onclick={() => (deleteDialogOpen = true)}
								class="ml-4"
							>
								<HugeiconsIcon icon={Delete01Icon} class="h-4 w-4" />
								Delete Account
							</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={deleteDialogOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title class="text-destructive">Delete Account</Dialog.Title>
			<Dialog.Description>
				This action cannot be undone. Your account will be scheduled for permanent deletion, after a
				grace period of <span class="font-semibold">14 days</span>. Your data will be anonymized.
			</Dialog.Description>
		</Dialog.Header>
		<div class="space-y-4">
			<div class="bg-destructive/10 rounded-lg p-4">
				<h4 class="mb-2 text-sm font-medium">What happens when you delete your account:</h4>
				<ul class="text-muted-foreground space-y-1 text-xs">
					<li>• Your profile information will be permanently removed</li>
					<li>• You will be logged out from all devices</li>
					<li>• Your comments will be anonymized</li>
					<li>• Transaction history will be preserved for compliance (anonymized)</li>
					<li>• You will not be able to recover this account</li>
				</ul>
			</div>
			<div class="space-y-2">
				<Label for="delete-confirmation">Type "DELETE MY ACCOUNT" to confirm:</Label>
				<Input
					id="delete-confirmation"
					bind:value={deleteConfirmationText}
					placeholder="DELETE MY ACCOUNT"
					class="font-mono"
				/>
			</div>
			<div class="space-y-2">
				<Label>6-digit code:</Label>
				<Input
					bind:value={dangerCodes.delete}
					inputmode="numeric"
					maxlength={6}
					autocomplete="one-time-code"
					placeholder="6-digit code"
					aria-label="6-digit code"
					class="font-mono"
				/>
				<div class="flex gap-2">
					<Button
						variant="outline"
						size="sm"
						onclick={() => sendDangerCode('delete')}
						disabled={sendingDangerCode === 'delete'}
					>
						{sendingDangerCode === 'delete' ? 'Sending…' : 'Email me a code'}
					</Button>
				</div>
				<p class="text-muted-foreground text-xs">
					{#if secStatus?.twoFactorEnabled}
						Enter a code from your authenticator app, or request an emailed code.
					{:else}
						A code is sent to your current email address.
					{/if}
				</p>
			</div>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (deleteDialogOpen = false)}>Cancel</Button>
			<Button
				variant="destructive"
				onclick={deleteAccount}
				disabled={isDeleting ||
					deleteConfirmationText !== 'DELETE MY ACCOUNT' ||
					!/^\d{6}$/.test(dangerCodes.delete.trim())}
			>
				{isDeleting ? 'Deleting...' : 'Delete Account'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={codePromptOpen}>
	<Dialog.Content class="sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>{codePromptTitle}</Dialog.Title>
			<Dialog.Description>{codePromptDescription}</Dialog.Description>
		</Dialog.Header>
		<div class="space-y-3">
			<Input
				bind:value={codePromptValue}
				inputmode="numeric"
				maxlength={6}
				autocomplete="one-time-code"
				placeholder="6-digit code"
				aria-label="6-digit code"
				aria-invalid={codePromptError}
				class={codePromptError ? 'border-destructive font-mono' : 'font-mono'}
				onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && confirmPromptCode()}
			/>
			{#if codePromptAllowsEmail}
				<Button
					variant="outline"
					size="sm"
					onclick={sendPromptCode}
					disabled={codePromptBusy}
				>
					{codePromptBusy ? 'Please wait…' : 'Email me a code'}
				</Button>
			{/if}
			<p class="text-muted-foreground text-xs">{codePromptHint}</p>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={closeCodePrompt} disabled={codePromptBusy}>Cancel</Button>
			<Button
				onclick={confirmPromptCode}
				disabled={codePromptBusy || !/^\d{6}$/.test(codePromptValue.trim())}
			>
				{codePromptBusy ? 'Verifying…' : codePromptConfirmLabel}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
