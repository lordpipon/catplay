<script lang="ts">
	import { m } from '$lib/paraglide/messages';
	import {
		LANGUAGE_NAMES,
		countryName,
		currentLocale,
		languageSetting,
		saveLanguage,
		translateText
	} from '$lib/i18n';
	import { keyboardMode, setKeyboardMode } from '$lib/stores/keyboard-mode';
	import { onRowKey } from '$lib/utils/keyboard';
	import Kbd from '$lib/components/self/Kbd.svelte';
	import { consentDialogOpen } from '$lib/stores/consent';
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

	const countries = COUNTRIES.map((c) => ({ ...c, name: countryName(c.code, c.name) })).sort((a, b) =>
		a.name.localeCompare(b.name, currentLocale())
	);

	const LANGUAGES = [
		{ value: 'auto', label: m.automatic_browser_language(), lang: undefined },
		...Object.entries(LANGUAGE_NAMES).map(([value, label]) => ({ value, label, lang: value }))
	];
	const savedLanguage = languageSetting();

	const GENDER_OPTIONS = [
		{ value: '', label: m.not_set(), icon: '—' },
		{ value: 'female', label: m.female(), icon: '♀' },
		{ value: 'male', label: m.male(), icon: '♂' },
		{ value: 'custom', label: m.custom(), icon: '✦' },
		{ value: 'prefer_not_to_say', label: m.prefer_not_to_say(), icon: '—' }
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
				toast.error(m.failed_to_load_blocked_users());
			}
		} catch {
			toast.error(m.failed_to_load_blocked_users());
		}
		blockedLoading = false;
	}

	async function unblockUser(username: string) {
		unblockingUser = username;
		try {
			const res = await fetch(`/api/user/${username}/block`, { method: 'DELETE' });
			if (res.ok) {
				blockedUsers = blockedUsers.filter((b) => b.username !== username);
				toast.success(m.unblocked_username({ username }));
			} else {
				toast.error(m.failed_to_unblock_user());
			}
		} catch {
			toast.error(m.failed_to_unblock_user());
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
				toast.error(m.profile_picture_must_be_smaller_than());
				(e.target as HTMLInputElement).value = '';
				return;
			}

			// Check file type
			if (!f.type.startsWith('image/')) {
				toast.error(m.please_select_a_valid_image_file());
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
			nameError = m.display_name_is_required();
		} else if (name.trim().length < 2) {
			nameError = m.display_name_must_be_at_least();
		} else if (name.trim().length > 50) {
			nameError = m.display_name_must_be_50_characters();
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
				toast.success(m.settings_updated_successfully());
			} else {
				const result = await res.json();
				toast.error(m.failed_to_update_settings(), {
					description: translateText(result.message || m.an_error_occurred_while_updating_your())
				});
			}
		} catch (error) {
			toast.error(m.failed_to_update_settings(), {
				description: m.an_unexpected_error_occurred()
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
				throw new Error(m.failed_to_save_volume_settings());
			}
		} catch (error) {
			console.error('Failed to save volume settings:', error);
			toast.error(m.failed_to_save_volume_settings());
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
				toast.error(m.failed_to_update_mention_settings());
			}
		} catch {
			disableMentions = !disableMentions;
			toast.error(m.failed_to_update_mention_settings());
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
					toast.error(m.could_not_enable_push_notifications_please());
					return;
				}
				// Confirm the server actually recorded the subscription before
				// showing success (the toggle must not lie).
				const confirmed = await fetch('/api/push/status')
					.then((res) => (res.ok ? res.json() : null))
					.then((data) => !!(data && data.registered))
					.catch(() => false);
				if (!confirmed) {
					toast.error(m.push_permission_granted_but_the_server());
					return;
				}
			} else {
				await disablePushNotifications();
			}
			pushEnabled = next;
			toast.success(translateText(next ? m.push_notifications_enabled() : m.push_notifications_disabled()));
		} catch (err) {
			console.error(err);
			toast.error(m.failed_to_update_push_notification_settings());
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
			? m.confirm_password_change()
			: codePromptPurpose === 'email'
				? m.confirm_email_change()
				: codePromptPurpose === 'disable2fa'
					? m.disable_two_factor_authentication()
					: m.confirm_authenticator_code()
	);
	const codePromptDescription = $derived(
		codePromptPurpose === 'enable2fa'
			? m.enter_the_6_digit_code_from()
			: codePromptPurpose === 'disable2fa' || secStatus?.twoFactorEnabled
				? m.enter_a_code_from_your_authenticator()
				: m.enter_the_6_digit_code_sent()
	);
	const codePromptConfirmLabel = $derived(
		codePromptPurpose === 'password'
			? m.update_password()
			: codePromptPurpose === 'email'
				? m.update_email()
				: codePromptPurpose === 'disable2fa'
					? m.disable_2fa()
					: m.confirm_enable()
	);
	const codePromptAllowsEmail = $derived(codePromptPurpose !== 'enable2fa');
	const codePromptHint = $derived(
		codePromptPurpose === 'enable2fa'
			? m.codes_come_from_google_authenticator_authy()
			: codePromptPurpose === 'disable2fa' || secStatus?.twoFactorEnabled
				? m.use_your_authenticator_app_or_request()
				: m.a_code_is_sent_to_email({ email: $USER_DATA?.email ?? m.your_email_address() })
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
			if (!res.ok) throw new Error(data.error || m.could_not_save_setting());
		} catch (err) {
			secStatus = previous;
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_save_setting()));
		}
	}

	async function sendDangerCode(purpose: DangerPurpose): Promise<boolean> {
		const target = secStatus?.email || $USER_DATA?.email;
		if (!target) {
			toast.error(m.no_email_address_on_this_account());
			return false;
		}
		sendingDangerCode = purpose;
		try {
			const res = await client.emailOtp.sendVerificationOtp({
				email: target,
				type: 'email-verification'
			});
			if (res.error) throw new Error(res.error.message || m.could_not_send_code());
			toast.success(m.code_sent_to_target({ target }));
			return true;
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_code()));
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
				if (res.error) throw new Error(res.error.message || m.could_not_send_code());
				twoFactorEmailRequested = true;
				toast.success(m.two_factor_code_sent_to_your());
				return;
			}

			const purpose: DangerPurpose = codePromptPurpose === 'password' ? 'password' : 'email';
			await sendDangerCode(purpose);
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_send_code()));
		} finally {
			codePromptBusy = false;
		}
	}

	async function confirmPromptCode() {
		if (codePromptBusy) return;
		const code = codePromptValue.trim();
		if (!/^\d{6}$/.test(code)) {
			codePromptError = true;
			toast.error(m.enter_the_6_digit_code());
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
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_verify_code()));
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
				toast.error(translateText(res.error.message || m.could_not_add_passkey()));
				return;
			}
			toast.success(m.passkey_added());
			passkeyName = '';
			await loadPasskeys();
		} finally {
			twoFactorBusy = false;
		}
	}

	async function removePasskey(id: string) {
		if (!confirm(m.remove_this_passkey_you_will_lose())) return;
		twoFactorBusy = true;
		try {
			const res = await client.passkey.deletePasskey({ id });
			if (res.error) {
				toast.error(translateText(res.error.message || m.could_not_remove_passkey()));
				return;
			}
			toast.success(m.passkey_removed());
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
		toast.success(m.n_2fa_setup_cancelled());
	}

	async function copyTotpSecret() {
		const secret = totpSecretFromUri(totpUri);
		if (!secret) return;
		try {
			await navigator.clipboard.writeText(secret);
			toast.success(m.manual_key_copied());
		} catch {
			toast.error(m.could_not_copy_key());
		}
	}

	async function beginTwoFactor() {
		if (!twoFactorPassword) {
			toast.error(m.enter_your_password_to_enable_2fa());
			return;
		}
		twoFactorBusy = true;
		try {
			const res = await client.twoFactor.enable({ password: twoFactorPassword });
			if (res.error) {
				toast.error(translateText(res.error.message || m.could_not_start_2fa_setup()));
				return;
			}
			totpUri = String((res.data as any)?.totpURI ?? '');
			totpQrDataUrl = buildTotpQr(totpUri);
			backupCodes = Array.isArray((res.data as any)?.backupCodes) ? (res.data as any).backupCodes : [];
			toast.success(m.scan_the_qr_code_or_enter());
		} finally {
			twoFactorBusy = false;
		}
	}

	async function confirmTwoFactor(code: string): Promise<boolean> {
		twoFactorBusy = true;
		try {
			const res = await client.twoFactor.verifyTotp({ code });
			if (res.error) {
				toast.error(translateText(res.error.message || m.invalid_authenticator_code()));
				return false;
			}
			totpUri = '';
			totpQrDataUrl = '';
			backupCodes = [];
			twoFactorPassword = '';
			toast.success(m.two_factor_authentication_enabled());
			await loadSecurity();
			return true;
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_enable_2fa()));
			return false;
		} finally {
			twoFactorBusy = false;
		}
	}

	async function disableTwoFactor(code: string): Promise<boolean> {
		if (!twoFactorDisablePassword) {
			toast.error(m.enter_your_current_password_to_disable());
			return false;
		}
		twoFactorBusy = true;
		try {
			const authenticator = await client.twoFactor.verifyTotp({ code });
			if (authenticator.error) {
				if (!twoFactorEmailRequested) {
					toast.error(translateText(authenticator.error.message || m.invalid_authenticator_code()));
					return false;
				}
				const emailed = await client.twoFactor.verifyOtp({ code });
				if (emailed.error) {
					toast.error(translateText(emailed.error.message || m.invalid_emailed_code()));
					return false;
				}
			}

			const res = await client.twoFactor.disable({ password: twoFactorDisablePassword });
			if (res.error) {
				toast.error(translateText(res.error.message || m.could_not_disable_2fa()));
				return false;
			}
			twoFactorDisablePassword = '';
			toast.success(m.two_factor_authentication_disabled());
			await loadSecurity();
			return true;
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.could_not_disable_2fa()));
			return false;
		} finally {
			twoFactorBusy = false;
		}
	}

	async function setPasswordInline() {
		if (secBusy) return;
		if (setPass1.length < 8) {
			toast.error(m.password_must_be_at_least_8());
			return;
		}
		if (setPass1 !== setPass2) {
			toast.error(m.passwords_dont_match());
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
				toast.error(translateText(d.message || d.error || m.failed_to_set_password()));
				return;
			}
			toast.success(m.password_set_you_can_now_sign());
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
			toast.error(m.password_must_be_at_least_8());
			return false;
		}
		if (newPassword !== confirmNewPassword) {
			toast.error(m.passwords_dont_match());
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
				toast.error(translateText(d.message || d.error || m.failed_to_change_password()));
				return false;
			}
			toast.success(m.password_changed());
			currentPassword = '';
			newPassword = '';
			confirmNewPassword = '';
			return true;
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.failed_to_change_password()));
			return false;
		} finally {
			secBusy = false;
		}
	}

	async function changeEmail(code: string): Promise<boolean> {
		if (secBusy) return false;
		if (!emailCurrentPassword) {
			toast.error(m.enter_your_current_password());
			return false;
		}
		if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
			toast.error(m.enter_a_valid_email_address());
			return false;
		}
		const domain = newEmail.split('@')[1]?.toLowerCase();
		if (domain && DISPOSABLE_DOMAINS.has(domain)) {
			toast.error(m.please_use_a_real_email_address());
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
				toast.error(translateText(d.message || d.error || m.failed_to_change_email()));
				return false;
			}
			toast.success(m.check_newemail_to_confirm_your_new({ newEmail }));
			newEmail = '';
			emailCurrentPassword = '';
			await loadSecurity();
			await invalidateAll();
			return true;
		} catch (err) {
			toast.error(translateText(err instanceof Error ? err.message : m.failed_to_change_email()));
			return false;
		} finally {
			secBusy = false;
		}
	}

	async function linkGoogle() {
		try {
			await client.linkSocial({ provider: 'google', callbackURL: '/settings' });
		} catch {
			toast.error(m.failed_to_start_google_linking());
		}
	}

	async function unlinkGoogle() {
		if (!secStatus?.canUnlinkGoogle) return;
		if (!confirm(m.unlink_your_google_account())) return;
		secBusy = true;
		try {
			const res = await fetch('/api/auth/unlink-account', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ providerId: 'google' })
			});
			const d = await res.json().catch(() => ({}));
			if (!res.ok) {
				toast.error(translateText(d.message || d.error || m.failed_to_unlink_google()));
				return;
			}
			toast.success(m.google_account_unlinked());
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
				throw new Error(m.download_service_unavailable());
			}

			const contentLength = headResponse.headers.get('Content-Length');
			if (contentLength) {
				const sizeInMB = parseInt(contentLength) / (1024 * 1024);
				if (sizeInMB > 50) {
					const proceed = confirm(
						m.your_data_export_is_sizeinmb_mb({ sizeInMB: sizeInMB.toFixed(1) })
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

			toast.success(m.your_data_download_has_started());
		} catch (error) {
			console.error('Download error:', error);
			toast.error(translateText('Failed to start data download: ' + (error as Error).message));
		} finally {
			isDownloading = false;
		}
	}

	async function deleteAccount() {
		if (deleteConfirmationText !== 'DELETE MY ACCOUNT') {
			haptic.trigger('error');
			toast.error(m.please_type_delete_my_account_to());
			return;
		}
		if (!/^\d{6}$/.test(dangerCodes.delete.trim())) {
			haptic.trigger('error');
			toast.error(m.enter_the_6_digit_code_sent_2());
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
					toast.error(m.account_deletion_already_scheduled(), {
						description: m.you_have_already_requested_account_deletion()
					});
				} else {
					throw new Error(result.message || m.failed_to_delete_account());
				}
			} else {
				toast.success(m.account_deletion_scheduled_successfully(), {
					description: translateText(result.message)
				});
			}
		} catch (error: any) {
			console.error('Delete account error:', error);
			toast.error(translateText('Failed to delete account: ' + error.message));
		} finally {
			isDeleting = false;
			deleteDialogOpen = false;
			deleteConfirmationText = '';
			dangerCodes.delete = '';
		}
	}
</script>

<SEO
	title={m.settings_catplay()}
	description="Manage your Catplay account settings, profile information, audio preferences, and privacy options."
	keywords="game account settings, profile settings game, privacy settings, audio settings game"
/>

<div class="page page-narrow">
	<h1 class="card-2">{m.settings()}</h1>

	<div class="card-content-3 interface-settings">
		<Card.Root>
			<Card.Header>
				<Card.Title>{m.language()}</Card.Title>
				<Card.Description>{m.choose_the_language_used_across_catplay()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<Select.Root
					type="single"
					value={savedLanguage}
					onValueChange={(choice) => choice !== savedLanguage && saveLanguage(choice)}
				>
					<Select.Trigger class="settings-select-trigger" aria-label={m.language()}>
						<span class="ellipsis-2"
							>{LANGUAGES.find((language) => language.value === savedLanguage)?.label}</span
						>
						<HugeiconsIcon icon={Down} class="settings-icon-16" />
					</Select.Trigger>
					<Select.Content class="settings-select-content">
						<Select.Group>
							{#each LANGUAGES as language (language.value)}
								<Select.Item value={language.value} label={language.label} class="settings-select-item">
									<span lang={language.lang}>{language.label}</span>
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
				<p class="fine-print">{m.changing_the_language_reloads_the_page()}</p>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title>{m.keyboard()}</Card.Title>
				<Card.Description>{m.use_catplay_without_a_mouse()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<div class="bar-3">
					<div>
						<Label for="keyboard-mode">{m.keyboard_mode()}</Label>
						<p class="note">{m.every_button_link_and_field_shows()}</p>
					</div>
					<Switch
						id="keyboard-mode"
						checked={$keyboardMode}
						onCheckedChange={(on) => setKeyboardMode(on)}
					/>
				</div>
				<ul class="shortcuts">
					<li><span><Kbd>Ctrl</Kbd> <Kbd>/</Kbd></span> {m.turn_keyboard_mode_on_or_off()}</li>
					<li><span><Kbd>Page Up</Kbd> <Kbd>Page Down</Kbd></span> {m.scroll_the_page()}</li>
					<li><span><Kbd>Esc</Kbd></span> {m.leave_a_field_or_clear_the()}</li>
					<li><span><Kbd>Ctrl</Kbd> <Kbd>K</Kbd></span> {m.quick_jump()}</li>
				</ul>
			</Card.Content>
		</Card.Root>
	</div>

	{#if !$USER_DATA}
		<div class="center">
			<div class="part-2">
				<div class="note-4">
					{m.you_need_to_be_logged_in_2()}
				</div>
				<Button onclick={() => (shouldSignIn = true)}>{m.sign_in()}</Button>
			</div>
		</div>
	{:else}
		<div class="card-content-3">
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.profile_settings()}</Card.Title>
					<Card.Description>{m.update_your_profile_information()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="inline-box-9">
						<div
							class="group part-9"
							role="button"
							tabindex="0"
							onclick={handleAvatarClick}
							aria-label={m.change()}
							onkeydown={onRowKey(handleAvatarClick)}
						>
							<Avatar.Root class="settings-avatar">
								<Avatar.Image src={currentAvatarUrl} alt={name} />
								<Avatar.Fallback>?</Avatar.Fallback>
							</Avatar.Root>
							<div
								class="settings-overlay"
							>
								<span class="copy-11">{m.change()}</span>
							</div>
						</div>
						<div>
							<h3 class="figure">{name}</h3>
							<p class="note">@{username}</p>
						</div>
					</div>

					<input
						type="file"
						accept="image/*"
						class="field"
						bind:this={fileInput}
						onchange={handleAvatarChange}
					/>

					<form onsubmit={handleSubmit} class="card-content-2">
						<div class="stack">
							<Label for="name">{m.display_name()}</Label>
							<Input
								id="name"
								bind:value={name}
								required
								class={nameError ? 'settings-input' : ''}
							/>
							{#if nameError}
								<p class="copy-12">{translateText(nameError)}</p>
							{/if}
						</div>

						<div class="stack">
							<Label for="username">{m.username()}</Label>
							<div class="part-3">
								<span class="overlay"
									>@</span
								>
								<Input
									id="username"
									bind:value={username}
									required
									pattern={'^[a-zA-Z0-9_]{3,30}$'}
									class="settings-input-2"
								/>
								<div class="overlay-2">
									{#if checkingUsername}
										<span class="note">{m.checking()}</span>
									{:else if username !== initialUsername}
										{#if usernameAvailable}
											<HugeiconsIcon icon={Tick01Icon} class="tone-up" />
										{:else}
											<span class="copy-12">{m.taken()}</span>
										{/if}
									{/if}
								</div>
							</div>
							<p class="fine-print">
								{m.only_letters_numbers_underscores_330_characters()}
							</p>
						</div>

						<div class="stack">
							<Label for="bio">{m.bio()}</Label>
							<Textarea id="bio" bind:value={bio} rows={4} placeholder={m.tell_us_about_yourself()} />
						</div>

						<div class="grid-box-5">
							<div class="stack">
								<Label>{m.country()}</Label>
								<Select.Root type="single" value={country} onValueChange={(v) => (country = v)}>
									<Select.Trigger
										class="settings-select-trigger"
									>
										<span class="ellipsis-2">
											{#if country}
												{@const c = getCountry(country)}
												{c ? `${c.flag} ${countryName(c.code, c.name)}` : m.select_country()}
											{:else}
												{m.not_set()}
											{/if}
										</span>
										<HugeiconsIcon icon={Down} class="settings-icon-16" />
									</Select.Trigger>
									<Select.Content
										class="settings-select-content"
									>
										<Select.Group>
											<Select.Item value="" label={m.not_set()} class="settings-select-item">
												<span class="inline-box-10">—</span>
												<span>{m.not_set()}</span>
											</Select.Item>
											{#each countries as c (c.code)}
												<Select.Item value={c.code} label={`${c.flag} ${c.name}`} class="settings-select-item">
													<span class="inline-box-11">{c.flag}</span>
													<span class="ellipsis-2">{c.name}</span>
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
							</div>

							<div class="stack">
								<Label>{m.gender()}</Label>
								<Select.Root type="single" value={genderChoice} onValueChange={(v) => (genderChoice = v)}>
									<Select.Trigger
										class="settings-select-trigger"
									>
										{@const selectedGender = GENDER_OPTIONS.find((o) => o.value === genderChoice)}
										<span class="inline-box-12">
											<span class="inline-box-13">{selectedGender?.icon ?? '—'}</span>
											<span class="ellipsis-2">{selectedGender?.label ?? m.not_set()}</span>
										</span>
										<HugeiconsIcon icon={Down} class="settings-icon-16" />
									</Select.Trigger>
									<Select.Content
										class="settings-select-content-2"
									>
										<Select.Group>
											{#each GENDER_OPTIONS as opt (opt.value)}
												<Select.Item value={opt.value} label={opt.label} class="settings-select-item">
													<span class="inline-box-13">{opt.icon}</span>
													<span>{opt.label}</span>
												</Select.Item>
											{/each}
										</Select.Group>
									</Select.Content>
								</Select.Root>
								{#if genderChoice === 'custom'}
									<Input
										placeholder={m.enter_your_gender()}
										bind:value={customGender}
										maxlength={30}
									/>
								{/if}
							</div>
						</div>

						<div class="stack">
							<Label for="bio">{m.timezone()}</Label>
							<Select.Root
								type="single"
								bind:value={timezone}
								onValueChange={(v) => (timezone = v)}
							>
								<Select.Trigger
									class="settings-select-trigger"
								>
									{timezone === '' ? m.none() : formatTimezone(+timezone)}
									<HugeiconsIcon icon={Down} class="icon-16" />
								</Select.Trigger>
								<Select.Content
									class="settings-select-content"
								>
									<Select.Group>
										<Select.Item value="" label={m.none()} class="settings-select-item">
											<HugeiconsIcon icon={Clock} class="icon-16-2" />
											<span>{m.none()}</span>
										</Select.Item>
										{#each timezoneList as timezone}
											<Select.Item value={timezone.toString()} label={formatTimezone(timezone)} class="settings-select-item">
												<HugeiconsIcon icon={Clock} class="icon-16-2" />
												<span>{formatTimezone(timezone)}</span>
											</Select.Item>
										{/each}
									</Select.Group>
								</Select.Content>
							</Select.Root>
						</div>

						<Button type="submit" disabled={loading || !isDirty || !!nameError}>
							{loading ? m.saving_2() : m.save_changes()}
						</Button>
					</form>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.audio_settings()}</Card.Title>
					<Card.Description>{m.adjust_volume_for_game_sounds()}</Card.Description>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="stack-3">
						<div class="bar">
							<Label class="settings-label">{m.volume()}</Label>
							<div class="inline-box">
								<Button aria-label={isMuted ? m.unmute() : m.mute()} variant="ghost" size="sm" onclick={toggleMute} class="settings-button">
									{#if isMuted}
										<HugeiconsIcon icon={VolumeMute01Icon} class="" />
									{:else}
										<HugeiconsIcon icon={VolumeHighIcon} class="" />
									{/if}
								</Button>
								<span class="note-8"
									>{Math.round(masterVolume)}%</span
								>
							</div>
						</div>
						{#if browser}
							<Slider aria-label={m.volume()}
								type="single"
								value={masterVolume}
								onValueChange={handleMasterVolumeChange}
								max={100}
								step={1}
								disabled={isMuted}
							/>
						{:else}
							<div class="inline-box-14">
								<div class="dot-2">
									<div
										class="overlay-3"
										style="width: {masterVolume}%"
									></div>
								</div>
							</div>
						{/if}
						<p class="fine-print">
							{m.controls_all_game_sounds_including_effects()}
						</p>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.notification_settings()}</Card.Title>
					<Card.Description>{m.control_how_you_receive_notifications()}</Card.Description>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="bar-7">
						<div class="stack-2">
							<h4 class="user-name">{m.mentions()}</h4>
							<p class="fine-print">
								{m.receive_notifications_when_someone_mentions_you()}
							</p>
						</div>
						<Switch aria-label={m.mentions()} checked={!disableMentions} onCheckedChange={toggleDisableMentions} />
					</div>
					{#if pushSupported}
						<div class="bar-7">
							<div class="stack-2">
								<h4 class="user-name">{m.push_notifications()}</h4>
								<p class="fine-print">
									{m.get_notified_about_rug_pulls_friend()}
								</p>
							</div>
							<Switch aria-label={m.push_notifications()} checked={pushEnabled} onCheckedChange={togglePush} />
						</div>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.emails()}</Card.Title>
					<Card.Description>
						{m.choose_which_account_activity_sends_you()}
					</Card.Description>
				</Card.Header>
				<Card.Content class="stack-3">
					{#if secStatus}
						<div class="bar-8">
							<div class="stack-2">
								<h4 class="user-name">{m.password_changes()}</h4>
								<p class="fine-print">{m.email_me_when_this_password_is()}</p>
							</div>
							<Switch aria-label={m.password_changes()}
								checked={secStatus.notifyPasswordChanges}
								onCheckedChange={(value) => updateSecuritySetting('notifyPasswordChanges', value)}
							/>
						</div>
						<div class="bar-8">
							<div class="stack-2">
								<h4 class="user-name">{m.email_changes()}</h4>
								<p class="fine-print">{m.email_me_when_my_account_email()}</p>
							</div>
							<Switch aria-label={m.email_changes()}
								checked={secStatus.notifyEmailChanges}
								onCheckedChange={(value) => updateSecuritySetting('notifyEmailChanges', value)}
							/>
						</div>
						<div class="bar-8">
							<div class="stack-2">
								<h4 class="user-name">{m.added_removed_passkeys()}</h4>
								<p class="fine-print">{m.email_me_when_a_passkey_is()}</p>
							</div>
							<Switch aria-label={m.added_removed_passkeys()}
								checked={secStatus.notifyPasskeys}
								onCheckedChange={(value) => updateSecuritySetting('notifyPasskeys', value)}
							/>
						</div>
						<div class="bar-8">
							<div class="stack-2">
								<h4 class="user-name">{m.sign_ins()}</h4>
								<p class="fine-print">{m.email_me_when_this_account_signs()}</p>
							</div>
							<Switch aria-label={m.sign_ins()}
								checked={secStatus.notifySignIns}
								onCheckedChange={(value) => updateSecuritySetting('notifySignIns', value)}
							/>
						</div>
						<div class="bar-8">
							<div class="stack-2">
								<h4 class="user-name">{m.require_email_code_after_login()}</h4>
								<p class="fine-print">
									{m.add_an_emailed_6_digit_code()}
								</p>
							</div>
							<Switch aria-label={m.require_email_code_after_login()}
								checked={secStatus.emailCodeRequired}
								disabled={secStatus.twoFactorEnabled}
								onCheckedChange={(value) => updateSecuritySetting('emailCodeRequired', value)}
							/>
						</div>
						{#if secStatus.twoFactorEnabled}
							<p class="fine-print">
								{m.an_authenticator_app_is_enabled_so()}
							</p>
						{/if}
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.blocked_users()}</Card.Title>
					<Card.Description
						>{m.users_youve_blocked_wont_appear_in()}</Card.Description
					>
				</Card.Header>
				<Card.Content class="stack">
					{#if blockedLoading}
						<p class="note">{m.loading()}</p>
					{:else if blockedUsers.length === 0}
						<p class="note">{m.you_havent_blocked_anyone()}</p>
					{:else}
						{#each paginatedBlocked as blocked}
							<div class="bar-6">
								<div class="inline-box-2">
									<a href="/user/{blocked.username}" class="link-2"
										>@{blocked.username}</a
									>
								</div>
								<Button
									variant="outline"
									size="sm"
									onclick={() => unblockUser(blocked.username)}
									disabled={unblockingUser === blocked.username}
								>
									{unblockingUser === blocked.username ? m.unblocking() : m.unblock()}
								</Button>
							</div>
						{/each}
						{#if blockedTotalPages > 1}
							<div class="inline-box-15">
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
													<HugeiconsIcon icon={ArrowLeft01Icon} class="" />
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
													<HugeiconsIcon icon={ArrowRight01Icon} class="" />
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
					<Card.Title>{m.account_security()}</Card.Title>
					<Card.Description>{m.manage_your_password_email_and_sign()}</Card.Description>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="bar-7">
						<div class="stack-2">
							<h4 class="user-name">{m.sign_in_methods()}</h4>
							<p class="inline-box-16">
								{#if secStatus?.hasPassword}
									<span class="inline-box-17"><HugeiconsIcon icon={Tick01Icon} class="settings-icon-14" />{m.email_password()}</span>
								{:else}
									<span class="tone-muted">{m.no_password_set()}</span>
								{/if}
								<span class="copy-13">·</span>
								{#if secStatus?.googleLinked}
									<span class="inline-box-17"><HugeiconsIcon icon={Tick01Icon} class="settings-icon-14" />Google</span>
								{:else}
									<span class="tone-muted">{m.google_not_linked()}</span>
								{/if}
							</p>
						</div>
						{#if secStatus && !secStatus.googleLinked}
							<Button variant="outline" size="sm" onclick={linkGoogle} disabled={secBusy} class="settings-button-2">
								{m.link_google()}
							</Button>
						{:else if secStatus?.googleLinked && secStatus.canUnlinkGoogle}
							<Button variant="outline" size="sm" onclick={unlinkGoogle} disabled={secBusy} class="settings-button-2">
								{m.unlink_google()}
							</Button>
						{/if}
					</div>

					{#if secStatus && !secStatus.hasPassword}
						<div class="settings-stack">
							<h4 class="title-3">{m.set_a_password()}</h4>
							<p class="fine-print">
								{m.set_a_password_so_you_can()}
							</p>
							<div class="grid-box-6">
								<div class="part-3">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder={m.new_password_min_8_chars()}
										bind:value={setPass1}
										class="settings-input-3"
									/>
									<button
										type="button"
										class="button-3"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
									</button>
								</div>
								<div class="part-3">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder={m.confirm_password_2()}
										bind:value={setPass2}
										onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && setPasswordInline()}
										class="settings-input-3"
									/>
									<button
										type="button"
										class="button-3"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
									</button>
								</div>
							</div>
							<Button size="sm" onclick={setPasswordInline} disabled={secBusy}>{m.set_password()}</Button>
						</div>
					{:else if secStatus?.hasPassword}
						<div class="settings-stack-2">
							<h4 class="user-name">{m.change_password()}</h4>
							<div class="grid-box-7">
								<div class="part-3">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder={m.current_password()}
										bind:value={currentPassword}
										class="settings-input-3"
									/>
									<button
										type="button"
										class="button-3"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
									</button>
								</div>
								<div class="part-3">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder={m.new_password_2()}
										bind:value={newPassword}
										class="settings-input-3"
									/>
									<button
										type="button"
										class="button-3"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
									</button>
								</div>
								<div class="part-3">
									<Input
										type={showPasswords ? 'text' : 'password'}
										placeholder={m.confirm_new_password()}
										bind:value={confirmNewPassword}
										onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && openCodePrompt('password')}
										class="settings-input-3"
									/>
									<button
										type="button"
										class="button-3"
										onclick={() => (showPasswords = !showPasswords)}
										aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
									>
										<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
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
								{m.continue()}
							</Button>
						</div>
					{/if}

					<div class="settings-stack-2">
						<h4 class="user-name">{m.change_email()}</h4>
						<p class="fine-print">{m.current_email_email({ email: $USER_DATA?.email })}</p>
						<div class="grid-box-6">
							<div class="part-3">
								<Input
									type={showPasswords ? 'text' : 'password'}
									placeholder={m.current_password()}
									bind:value={emailCurrentPassword}
									class="settings-input-3"
								/>
								<button
									type="button"
									class="button-3"
									onclick={() => (showPasswords = !showPasswords)}
									aria-label={showPasswords ? m.hide_passwords() : m.show_passwords()}
								>
									<HugeiconsIcon icon={showPasswords ? ViewOffIcon : ViewIcon} class="icon-16" />
								</button>
							</div>
							<Input type="email" placeholder={m.new_email_address()} bind:value={newEmail} />
						</div>
						<Button
							size="sm"
							onclick={() => openCodePrompt('email')}
							disabled={secBusy || !emailCurrentPassword || !newEmail}
						>
							{m.continue()}
						</Button>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.passkeys_two_factor()}</Card.Title>
					<Card.Description>{m.add_passwordless_sign_in_and_protect()}</Card.Description>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="settings-stack-2">
						<h4 class="user-name">{m.passkeys()}</h4>
						<p class="fine-print">
							{m.passkeys_let_you_sign_in_with()}
						</p>
						{#if passkeys.length}
							<div class="stack">
								{#each passkeys as passkey (passkey.id)}
									<div class="bar-9">
										<div class="sized-2">
											<p class="ellipsis">{passkey.name || m.unnamed_passkey()}</p>
											<p class="fine-print">
												{passkey.deviceType || m.device()}
												{#if passkey.createdAt} · {new Date(passkey.createdAt).toLocaleDateString(currentLocale())}{/if}
											</p>
										</div>
										<Button
											variant="ghost"
											size="sm"
											onclick={() => removePasskey(passkey.id)}
											disabled={twoFactorBusy}
										>
											{m.remove()}
										</Button>
									</div>
								{/each}
							</div>
						{:else}
							<p class="fine-print">{m.no_passkeys_added_yet()}</p>
						{/if}
						<div class="inline-box-3">
							<Input
								placeholder={m.passkey_name_optional()}
								bind:value={passkeyName}
								onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && addPasskey()}
							/>
							<Button size="sm" onclick={addPasskey} disabled={twoFactorBusy}>{m.add_passkey()}</Button>
						</div>
					</div>

					<div class="settings-stack-2">
						<h4 class="user-name">{m.authenticator_app_totp()}</h4>
						{#if secStatus?.twoFactorEnabled}
							<p class="fine-print">
								{m.enter_your_current_password_then_confirm()}
							</p>
							<div class="stack">
								<Input
									type="password"
									placeholder={m.current_password()}
									bind:value={twoFactorDisablePassword}
								/>
								<Button
									variant="outline"
									size="sm"
									onclick={() => openCodePrompt('disable2fa')}
									disabled={twoFactorBusy || !twoFactorDisablePassword}
								>
									{m.continue()}
								</Button>
							</div>
						{:else}
							<p class="fine-print">
								{m.requires_a_password_set_one_above()}
							</p>
							<div class="inline-box-3">
								<Input
									type="password"
									placeholder={m.current_password()}
									bind:value={twoFactorPassword}
								/>
								<Button
									size="sm"
									onclick={beginTwoFactor}
									disabled={twoFactorBusy || !secStatus?.hasPassword || !twoFactorPassword}
								>
									{m.set_up_2fa()}
								</Button>
							</div>
							{#if totpUri}
								<div class="settings-stack-3">
									{#if totpQrDataUrl}
										<div class="inline-box-18">
											<img
												src={totpQrDataUrl}
												alt={m.scan_this_qr_code_with_your()}
												class="image"
											/>
										</div>
										<p class="fine-print-4">
											{m.scan_with_your_phone_or_enter()}
										</p>
									{:else}
										<p class="copy-14">{m.enter_the_manual_key_in_your()}</p>
									{/if}
									<div class="stack-2">
										<p class="copy-14">
											{m.manual_setup_key_totpuri({ totpUri: totpAccountFromUri(totpUri) ? ` ${m.for_totpuri({ totpUri: totpAccountFromUri(totpUri) })}` : '' })}
										</p>
										<div class="inline-box-3">
											<Input value={totpSecretFromUri(totpUri)} readonly />
											<Button
												variant="outline"
												size="sm"
												onclick={copyTotpSecret}
												disabled={!totpSecretFromUri(totpUri)}
											>
												{m.copy()}
											</Button>
										</div>
										<p class="fine-print">
											{m.works_with_google_authenticator_authy_and()}
										</p>
									</div>
									<div class="inline-box-3">
										<Button
											size="sm"
											onclick={() => openCodePrompt('enable2fa')}
											disabled={twoFactorBusy}
										>
											{m.continue()}
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onclick={cancelTwoFactorSetup}
											disabled={twoFactorBusy}
										>
											{m.cancel()}
										</Button>
									</div>
									{#if backupCodes.length}
										<div class="stack-2">
											<p class="copy-14">{m.save_your_backup_codes()}</p>
											<div class="inline-box-19">
												{#each backupCodes as code}
													<code class="code">{code}</code>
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
					<Card.Title>{m.data_privacy()}</Card.Title>
					<Card.Description>{m.manage_your_personal_data_and_account()}</Card.Description>
				</Card.Header>
				<Card.Content class="card-content-2">
					<div class="card-content-2">
						<div class="bar-7">
							<div class="stack-2">
								<h4 class="user-name">{m.download_your_data()}</h4>
								<p class="fine-print">
									{m.export_a_complete_copy_of_your()}
								</p>
							</div>
							<Button
								variant="outline"
								size="sm"
								onclick={downloadUserData}
								disabled={isDownloading}
								class="settings-button-2"
							>
								<HugeiconsIcon icon={Download01Icon} class="" />
								{isDownloading ? m.downloading() : m.download_data()}
							</Button>
						</div>

						<div class="bar-7">
							<div class="stack-2">
								<h4 class="user-name">{m.cookie_settings()}</h4>
								<p class="fine-print">{m.allow_or_withdraw_advertising_cookies()}</p>
							</div>
							<Button variant="outline" size="sm" class="settings-button-2" onclick={() => consentDialogOpen.set(true)}>
								{m.manage_cookies()}
							</Button>
						</div>

						<div
							class="bar-10"
						>
							<div class="stack-2">
								<h4 class="title-4">{m.delete_account()}</h4>
								<p class="fine-print">
									{m.schedule_your_account_for_permanent_deletion()}
								</p>
							</div>
							<Button
								variant="destructive"
								size="sm"
								onclick={() => (deleteDialogOpen = true)}
								class="settings-button-2"
							>
								<HugeiconsIcon icon={Delete01Icon} class="" />
								{m.delete_account()}
							</Button>
						</div>
					</div>
				</Card.Content>
			</Card.Root>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={deleteDialogOpen}>
	<Dialog.Content class="dialog-content">
		<Dialog.Header>
			<Dialog.Title class="tone-down">{m.delete_account()}</Dialog.Title>
			<Dialog.Description>
				{m.this_action_cannot_be_undone_your()} <span class="copy-5">{m.n_14_days()}</span>{m.your_data_will_be_anonymized()}
			</Dialog.Description>
		</Dialog.Header>
		<div class="card-content-2">
			<div class="spaced-5">
				<h4 class="title-5">{m.what_happens_when_you_delete_your()}</h4>
				<ul class="settings-list">
					<li>{m.your_profile_information_will_be_permanently()}</li>
					<li>{m.you_will_be_logged_out_from()}</li>
					<li>{m.your_comments_will_be_anonymized()}</li>
					<li>{m.transaction_history_will_be_preserved_for()}</li>
					<li>{m.you_will_not_be_able_to()}</li>
				</ul>
			</div>
			<div class="stack">
				<Label for="delete-confirmation">{m.type_delete_my_account_to_confirm()}</Label>
				<Input
					id="delete-confirmation"
					bind:value={deleteConfirmationText}
					placeholder="DELETE MY ACCOUNT"
					class="badge"
				/>
			</div>
			<div class="stack">
				<Label>{m.n_6_digit_code_2()}</Label>
				<Input
					bind:value={dangerCodes.delete}
					inputmode="numeric"
					maxlength={6}
					autocomplete="one-time-code"
					placeholder={m.n_6_digit_code()}
					aria-label={m.n_6_digit_code()}
					class="badge"
				/>
				<div class="inline-box-3">
					<Button
						variant="outline"
						size="sm"
						onclick={() => sendDangerCode('delete')}
						disabled={sendingDangerCode === 'delete'}
					>
						{sendingDangerCode === 'delete' ? m.sending_2() : m.email_me_a_code()}
					</Button>
				</div>
				<p class="fine-print">
					{#if secStatus?.twoFactorEnabled}
						{m.enter_a_code_from_your_authenticator()}
					{:else}
						{m.a_code_is_sent_to_your()}
					{/if}
				</p>
			</div>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={() => (deleteDialogOpen = false)}>{m.cancel()}</Button>
			<Button
				variant="destructive"
				onclick={deleteAccount}
				disabled={isDeleting ||
					deleteConfirmationText !== 'DELETE MY ACCOUNT' ||
					!/^\d{6}$/.test(dangerCodes.delete.trim())}
			>
				{isDeleting ? m.deleting() : m.delete_account()}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={codePromptOpen}>
	<Dialog.Content class="settings-dialog-content">
		<Dialog.Header>
			<Dialog.Title>{codePromptTitle}</Dialog.Title>
			<Dialog.Description>{codePromptDescription}</Dialog.Description>
		</Dialog.Header>
		<div class="stack-3">
			<Input
				bind:value={codePromptValue}
				inputmode="numeric"
				maxlength={6}
				autocomplete="one-time-code"
				placeholder={m.n_6_digit_code()}
				aria-label={m.n_6_digit_code()}
				aria-invalid={codePromptError}
				class={codePromptError ? 'settings-input-4' : 'settings-input-5'}
				onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && confirmPromptCode()}
			/>
			{#if codePromptAllowsEmail}
				<Button
					variant="outline"
					size="sm"
					onclick={sendPromptCode}
					disabled={codePromptBusy}
				>
					{codePromptBusy ? m.please_wait_2() : m.email_me_a_code()}
				</Button>
			{/if}
			<p class="fine-print">{codePromptHint}</p>
		</div>
		<Dialog.Footer>
			<Button variant="outline" onclick={closeCodePrompt} disabled={codePromptBusy}>{m.cancel()}</Button>
			<Button
				onclick={confirmPromptCode}
				disabled={codePromptBusy || !/^\d{6}$/.test(codePromptValue.trim())}
			>
				{codePromptBusy ? m.verifying_2() : codePromptConfirmLabel}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	.interface-settings {
		margin-bottom: 1.5rem;
	}

	.shortcuts {
		display: grid;
		gap: 0.5rem;
		margin-top: 1rem;
		font-size: 0.875rem;
		color: var(--muted-foreground);
	}

	.shortcuts li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}

	.inline-box-9 {
		margin-bottom: 1.5rem;
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.part-9 {
		position: relative;
		cursor: pointer;
	}

	:global(.settings-avatar) {
		width: 5rem;
		height: 5rem;
	}

	:global(.settings-overlay) {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background-color: color-mix(in oklab, #000 50%, transparent);
		opacity: 0%;
		transition-property: opacity;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	@media (hover: hover) {
		:global(.settings-overlay:is(:where(.group):hover *)) {
			opacity: 100%;
		}
	}

	.copy-11 {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: #fff;
	}

	.field {
		display: none;
	}

	.copy-12 {
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--destructive);
	}

	.overlay {
		position: absolute;
		top: 1rem;
		left: 0.75rem;
		translate: 0 -50%;
		color: var(--muted-foreground);
	}

	:global(.settings-input-2) {
		padding-left: 2rem;
	}

	.overlay-2 {
		position: absolute;
		top: 0.375rem;
		right: 0.75rem;
	}

	.grid-box-5 {
		display: grid;
		gap: 1rem;
	}

	@media (width >= 40rem) {
		.grid-box-5 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(.settings-select-trigger) {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		border-color: var(--input);
		background-color: transparent;
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		white-space: nowrap;
		box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
		transition-property: color,box-shadow;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
		outline-style: none;
	}

	:global(.settings-select-trigger:focus-visible) {
		border-color: var(--ring);
		box-shadow: 0 0 0 3px color-mix(in oklab, var(--ring) 50%, transparent), 0 1px 2px 0 rgb(0 0 0 / 0.05);
	}

	:global(.settings-select-trigger:disabled) {
		cursor: not-allowed;
		opacity: 50%;
	}

	:global(.settings-select-trigger[aria-invalid="true"]) {
		border-color: var(--destructive);
	}

	:global(.settings-select-trigger[data-placeholder]) {
		color: var(--muted-foreground);
	}

	:global(.settings-select-trigger[data-size="default"]) {
		height: 2.25rem;
	}

	:global(.settings-select-trigger[data-size="sm"]) {
		height: 2rem;
	}

	:global(:is(.settings-select-trigger > *)[data-slot="select-value"]) {
		overflow: hidden;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 1;
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	:global(.settings-select-trigger:is(.dark *)) {
		background-color: color-mix(in oklab, var(--input) 30%, transparent);
	}

	@media (hover: hover) {
		:global(.settings-select-trigger:is(.dark *):hover) {
			background-color: color-mix(in oklab, var(--input) 50%, transparent);
		}
	}

	:global(.settings-select-trigger:is(.dark *)[aria-invalid="true"]) {
		box-shadow: none;
	}

	:global(.settings-select-trigger svg) {
		pointer-events: none;
		flex-shrink: 0;
	}

	:global(:where(.settings-select-trigger svg)) {
		width: 1rem;
		height: 1rem;
	}

	:global(.settings-select-trigger svg:not([class*='tone-'])) {
		color: var(--muted-foreground);
	}

	:global(.settings-icon-16) {
		height: 1rem;
		width: 1rem;
		flex-shrink: 0;
	}

	:global(.settings-select-content) {
		position: relative;
		z-index: 50;
		max-height: 18rem;
		min-width: 8rem;
		transform-origin: var(--bits-select-content-transform-origin);
		overflow-x: hidden;
		overflow-y: auto;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		background-color: var(--popover);
		padding: 0.25rem;
		color: var(--popover-foreground);
		box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	:global(.settings-select-content[data-side="bottom"]) {
		translate: 0 0.25rem;
		--enter-translate-y: calc(2*var(--spacing)*-1);
	}

	:global(.settings-select-content[data-side="left"]) {
		translate: -0.25rem 0;
		--enter-translate-x: calc(2*var(--spacing));
	}

	:global(.settings-select-content[data-side="right"]) {
		translate: 0.25rem 0;
		--enter-translate-x: calc(2*var(--spacing)*-1);
	}

	:global(.settings-select-content[data-side="top"]) {
		translate: 0 -0.25rem;
		--enter-translate-y: calc(2*var(--spacing));
	}

	:global(.settings-select-content[data-state="closed"]) {
		animation: exit .15s ease 0s 1 normal none;
		--exit-opacity: 0;
		--exit-opacity: 0;
		--exit-scale: 95%;
		--exit-scale: .95;
	}

	:global(.settings-select-content[data-state="open"]) {
		animation: enter .15s ease 0s 1 normal none;
		--enter-opacity: 0;
		--enter-opacity: 0;
		--enter-scale: 95%;
		--enter-scale: .95;
	}

	:global(.settings-select-item) {
		display: flex;
		cursor: pointer;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--radius-sm);
		padding-inline: 0.5rem;
		padding-block: 0.375rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		outline-style: none;
		-webkit-user-select: none;
		user-select: none;
	}

	:global(.settings-select-item[data-highlighted]) {
		background-color: var(--accent);
		color: var(--accent-foreground);
	}

	.inline-box-10 {
		display: inline-flex;
		width: 1.25rem;
		justify-content: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.inline-box-11 {
		display: inline-flex;
		width: 1.25rem;
		justify-content: center;
		font-size: 1rem;
		line-height: 1;
	}

	.inline-box-12 {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.inline-box-13 {
		display: inline-flex;
		width: 1rem;
		justify-content: center;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(.settings-select-content-2) {
		position: relative;
		z-index: 50;
		max-height: var(--bits-select-content-available-height);
		min-width: 8rem;
		transform-origin: var(--bits-select-content-transform-origin);
		overflow-x: hidden;
		overflow-y: auto;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		background-color: var(--popover);
		padding: 0.25rem;
		color: var(--popover-foreground);
		box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	:global(.settings-select-content-2[data-side="bottom"]) {
		translate: 0 0.25rem;
		--enter-translate-y: calc(2*var(--spacing)*-1);
	}

	:global(.settings-select-content-2[data-side="left"]) {
		translate: -0.25rem 0;
		--enter-translate-x: calc(2*var(--spacing));
	}

	:global(.settings-select-content-2[data-side="right"]) {
		translate: 0.25rem 0;
		--enter-translate-x: calc(2*var(--spacing)*-1);
	}

	:global(.settings-select-content-2[data-side="top"]) {
		translate: 0 -0.25rem;
		--enter-translate-y: calc(2*var(--spacing));
	}

	:global(.settings-select-content-2[data-state="closed"]) {
		animation: exit .15s ease 0s 1 normal none;
		--exit-opacity: 0;
		--exit-opacity: 0;
		--exit-scale: 95%;
		--exit-scale: .95;
	}

	:global(.settings-select-content-2[data-state="open"]) {
		animation: enter .15s ease 0s 1 normal none;
		--enter-opacity: 0;
		--enter-opacity: 0;
		--enter-scale: 95%;
		--enter-scale: .95;
	}

	:global(.settings-label) {
		font-size: 1rem;
		line-height: 1.5;
		font-weight: 500;
	}

	:global(.settings-button) {
		height: 2rem;
		width: 2rem;
		padding: 0;
	}

	.note-8 {
		width: 2.5rem;
		text-align: right;
		font-size: 0.875rem;
		line-height: 1.4286;
		color: var(--muted-foreground);
	}

	.inline-box-14 {
		position: relative;
		display: flex;
		width: 100%;
		touch-action: none;
		align-items: center;
		-webkit-user-select: none;
		user-select: none;
	}

	.dot-2 {
		position: relative;
		height: 0.5rem;
		width: 100%;
		flex-grow: 1;
		overflow: hidden;
		border-radius: 9999px;
		background-color: var(--secondary);
	}

	.overlay-3 {
		position: absolute;
		height: 100%;
		background-color: var(--primary);
		transition-property: all;
		transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		transition-duration: 150ms;
	}

	.bar-7 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	.bar-8 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	.link-2 {
		font-weight: 500;
	}

	@media (hover: hover) {
		.link-2:hover {
			text-decoration-line: underline;
		}
	}

	.inline-box-15 {
		margin-top: 1rem;
		display: flex;
		justify-content: center;
	}

	.inline-box-16 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	.inline-box-17 {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	:global(.settings-icon-14) {
		height: 0.875rem;
		width: 0.875rem;
		color: var(--success);
	}

	.copy-13 {
		opacity: 40%;
	}

	:global(.settings-button-2) {
		margin-left: 1rem;
	}

	:global(.settings-stack) {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--warning) 40%, transparent);
		background-color: color-mix(in oklab, var(--warning) 5%, transparent);
		padding: 1rem;
	}

	:global(:where(.settings-stack > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	.title-3 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--warning);
	}

	.grid-box-6 {
		display: grid;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.grid-box-6 {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	:global(.settings-input-3) {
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

	:global(.settings-stack-2) {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	:global(:where(.settings-stack-2 > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	.grid-box-7 {
		display: grid;
		gap: 0.5rem;
	}

	@media (width >= 40rem) {
		.grid-box-7 {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	.bar-9 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		padding-inline: 0.75rem;
		padding-block: 0.5rem;
	}

	:global(.settings-stack-3) {
		border-radius: var(--radius-md);
		background-color: color-mix(in oklab, var(--muted) 40%, transparent);
		padding: 0.75rem;
	}

	:global(:where(.settings-stack-3 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	.inline-box-18 {
		display: flex;
		justify-content: center;
	}

	.image {
		height: 10rem;
		width: 10rem;
		border-radius: var(--radius-md);
		background-color: var(--background);
		padding: 0.5rem;
	}

	.copy-14 {
		font-size: 0.75rem;
		line-height: 1.3333;
		font-weight: 500;
	}

	.inline-box-19 {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	.code {
		border-radius: 0.25rem;
		border-style: solid;
		border-width: 1px;
		background-color: var(--background);
		padding-inline: 0.5rem;
		padding-block: 0.25rem;
		font-size: 0.75rem;
		line-height: 1.3333;
	}

	.bar-10 {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		border-color: color-mix(in oklab, var(--destructive) 20%, transparent);
		background-color: color-mix(in oklab, var(--destructive) 5%, transparent);
		padding: 1rem;
	}

	.title-4 {
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
		color: var(--destructive);
	}

	.spaced-5 {
		border-radius: var(--radius);
		background-color: color-mix(in oklab, var(--destructive) 10%, transparent);
		padding: 1rem;
	}

	.title-5 {
		margin-bottom: 0.5rem;
		font-size: 0.875rem;
		line-height: 1.4286;
		font-weight: 500;
	}

	:global(.settings-list) {
		font-size: 0.75rem;
		line-height: 1.3333;
		color: var(--muted-foreground);
	}

	:global(:where(.settings-list > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	@media (width >= 40rem) {
		:global(.settings-dialog-content) {
			max-width: 24rem;
		}
	}

	:global(.settings-input) {
		border-color: var(--destructive);
	}

	:global(.settings-input-4) {
		border-color: var(--destructive);
		font-variant-numeric: tabular-nums;
	}

	:global(.settings-input-5) {
		font-variant-numeric: tabular-nums;
	}
</style>
