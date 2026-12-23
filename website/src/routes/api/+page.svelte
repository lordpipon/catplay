<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Progress } from '$lib/components/ui/progress';
	import { Alert, AlertDescription } from '$lib/components/ui/alert';
	import * as Collapsible from '$lib/components/ui/collapsible';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import { Key01Icon, Alert02Icon, ArrowDown01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
	import { toast } from 'svelte-sonner';
	import Codeblock from '$lib/components/self/Codeblock.svelte';
	import { USER_DATA } from '$lib/stores/user-data';
	import SignInConfirmDialog from '$lib/components/self/SignInConfirmDialog.svelte';

	let { data } = $props();
	let apiKey = $state(null);
	let apiKeyId = $state<string | null>(data.apiKey?.id || null);
	let justCreated = $state(false);
	let credits = $state(data.apiKey?.remaining || 0);
	let todayUsage = $state(data.todayUsage || 0);
	let shouldSignIn = $state(false);
	let unlimited = $state(data.unlimited ?? false);

	const maxDailyRequests = data.maxDailyRequests ?? 2000;
	const usagePercentage = $derived(
		unlimited ? 100 : Math.min(100, (todayUsage / maxDailyRequests) * 100)
	);

	let loading = $state(false);

	// State for collapsible sections
	let authOpen = $state(false);
	let topCoinsOpen = $state(false);
	let marketDataOpen = $state(false);
	let coinDetailsOpen = $state(false);
	let holdersOpen = $state(false);
	let hopiumOpen = $state(false);
	let hopiumDetailsOpen = $state(false);
	let rateLimitingOpen = $state(false);
	let customScriptsOpen = $state(false);
	let errorResponsesOpen = $state(false);

	async function createKey() {
		loading = true;
		try {
			const response = await fetch('/api/keys', {
				method: 'POST'
			});
			if (!response.ok) throw new Error('Failed to create key');
			const { id, key, remaining } = await response.json();
			apiKeyId = id;
			apiKey = key;
			credits = remaining;

			justCreated = true;
			toast.success('API key created');
		} catch (err) {
			toast.error('Failed to create API key');
		} finally {
			loading = false;
		}
	}

	async function regenerateKey() {
		loading = true;
		try {
			const response = await fetch(`/api/keys/${apiKeyId}/regenerate`, {
				method: 'POST'
			});
			if (!response.ok) throw new Error('Failed to regenerate key');
			const { id, key, remaining } = await response.json();
			apiKeyId = id;
			apiKey = key;
			credits = remaining;
			justCreated = true;
			toast.success('API key regenerated');
		} catch (err) {
			toast.error('Failed to regenerate key');
		} finally {
			loading = false;
		}
	}
</script>

<SignInConfirmDialog bind:open={shouldSignIn} />

<div class="page page-narrow card-content-3">
	<div>
		<h1>API Access</h1>
		<p class="tone-muted">Manage your API access and usage</p>
	</div>

	{#if !$USER_DATA}
		<Card>
			<CardContent class="api-card-content">
				<HugeiconsIcon icon={Key01Icon} class="api-icon-48" />
				<h3 class="title-2">Sign in required</h3>
				<p class="note-8">Sign in to get your free API key.</p>
				<Button onclick={() => (shouldSignIn = true)}>Sign In</Button>
			</CardContent>
		</Card>
	{:else}
		<Card>
			<CardHeader>
				<CardTitle>Today's Usage</CardTitle>
			</CardHeader>
			<CardContent>
				<div class="stack">
					{#if unlimited}
						<div class="bar-3">
							<span>{todayUsage.toLocaleString()} requests today</span>
							<span>Unlimited</span>
						</div>
						<Progress aria-label={"API usage"} value={usagePercentage} class="api-progress" />
						<p class="fine-print">
							@lordpipon has unlimited API access.
						</p>
					{:else}
						<div class="bar-3">
							<span>{todayUsage.toLocaleString()} requests</span>
							<span>{maxDailyRequests.toLocaleString()} max</span>
						</div>
						<Progress aria-label={"API usage"} value={usagePercentage} class="api-progress" />
						<p class="fine-print">
							{Math.max(0, maxDailyRequests - todayUsage).toLocaleString()} requests remaining today
						</p>
					{/if}
				</div>
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<div class="bar-7">
					<div>
						<CardTitle>API Key</CardTitle>
						<p class="note">
							Use this key to authenticate your API requests
						</p>
					</div>
					{#if apiKeyId}
						<Button variant="outline" onclick={regenerateKey} disabled={loading}>
							<HugeiconsIcon icon={Key01Icon} class="" />
							Regenerate
						</Button>
					{/if}
				</div>
			</CardHeader>
			<CardContent>
				{#if apiKey && justCreated}
					<div class="card-content-2">
						<Codeblock text={apiKey} />
						<Alert>
							<HugeiconsIcon icon={Alert02Icon} class="icon-16" />
							<AlertDescription>
								This is the only time your full API key will be shown. If you lose it, you'll need
								to create a new one.
							</AlertDescription>
						</Alert>
					</div>
				{:else if !apiKey && data.apiKey && apiKeyId}
					<div class="card-content-2">
						<Codeblock text={`${data.apiKey.prefix}${'x'.repeat(64)}`} displayOnly={true} />
						<p class="fine-print">
							For security reasons, the full API key is only shown once upon creation. If you've
							lost your key, you'll need to regenerate it.
						</p>
					</div>
				{:else}
					<Button onclick={createKey} disabled={loading}>
						<HugeiconsIcon icon={Key01Icon} class="" />
						Create API Key
					</Button>
				{/if}
			</CardContent>
		</Card>

		<Card>
			<CardHeader>
				<CardTitle>API Documentation</CardTitle>
			</CardHeader>
			<CardContent class="card-content-2">
				<Collapsible.Root bind:open={authOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<h3 class="figure">Authentication</h3>
						{#if authOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Include your API key in the Authorization header for all requests:
						</p>
						<Codeblock
							text={`Authorization: Bearer ${data.apiKey?.prefix ?? 'ctpl_'}your_api_key`}
							displayOnly={true}
						/>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={customScriptsOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Custom Scripts & Bots</h3>
							<p class="note">Build your own market trackers and tools</p>
						</div>
						{#if customScriptsOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Use the API with any language that can make HTTP requests. All you need is an API key
							(created above) passed as a <code class="code">Bearer</code> token.
							Below are ready-to-use examples for tracking the market.
						</p>

						<div class="stack">
							<h4 class="copy-2">JavaScript — live market watcher (Node 18+ / Bun)</h4>
							<Codeblock
								text={`const API_KEY = process.env.CATPLAY_API_KEY;
const BASE = 'https://catplay.org';

async function api(path) {
  const res = await fetch(BASE + path, {
    headers: { Authorization: \`Bearer \${API_KEY}\` }
  });
  if (!res.ok) throw new Error(\`\${res.status}: \${await res.text()}\`);
  return res.json();
}

async function watchMarket() {
  const { coins } = await api('/api/v1/market?sortBy=change24h&sortOrder=desc&limit=10');

  console.clear();
  console.log('Top movers right now:');
  for (const c of coins) {
    console.log(
      \`\${c.symbol.padEnd(8)} $\${c.price.toFixed(4).padStart(12)}  \${c.change24h >= 0 ? '+' : ''}\${c.change24h.toFixed(2)}%\`
    );
  }
}

setInterval(watchMarket, 30_000);
watchMarket();`}
								displayOnly={true}
							/>
						</div>

						<div class="stack">
							<h4 class="copy-2">Python — price alert for a specific coin</h4>
							<Codeblock
								text={`import os, time, requests

API_KEY = os.environ["CATPLAY_API_KEY"]
BASE = "https://catplay.org"

def get_coin(symbol):
    r = requests.get(
        f"{BASE}/api/v1/coin/{symbol}",
        headers={"Authorization": f"Bearer {API_KEY}"},
    )
    r.raise_for_status()
    return r.json()["coin"]

while True:
    coin = get_coin("TEST")
    price = float(coin["currentPrice"])
    print(f"*{coin['symbol']}: \${price:,.6f}")

    if price > 1.0:
        print("Alert: price crossed $1.00!")
        break
    time.sleep(60)`}
								displayOnly={true}
							/>
						</div>

						<div class="stack">
							<h4 class="copy-2">curl — quick checks from the terminal</h4>
							<Codeblock
								text={`# Top movers
curl -H "Authorization: Bearer ctpl_yourkey" \\
  "https://catplay.org/api/v1/market?sortBy=change24h&sortOrder=desc&limit=5"

# Coin details with candles
curl -H "Authorization: Bearer ctpl_yourkey" \\
  "https://catplay.org/api/v1/coin/TEST"`}
								displayOnly={true}
							/>
						</div>

						<div class="box">
							<p class="copy-2">Ideas for scripts</p>
							<ul class="api-list">
								<li>Discord bot that posts top movers every hour</li>
								<li>Portfolio tracker syncing your holdings into a spreadsheet</li>
								<li>Price alerts via webhooks or push notifications</li>
								<li>Custom dashboards charting candlestick data from /api/v1/coin</li>
							</ul>
							<p class="note-9">
								Rate limit still applies (2,000 requests/day), so poll no faster than every ~45s.
							</p>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={topCoinsOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Top Coins</h3>
							<p class="note">GET /api/v1/top</p>
						</div>
						{#if topCoinsOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">Returns the top 50 coins by market cap.</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock text="GET https://catplay.org/api/v1/top" displayOnly={true} />
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "coins": [
    {
      "symbol": "TEST",
      "name": "Test",
      "icon": "coins/test.webp",
      "price": 76.52377103,
      "change24h": 7652377003.1039,
      "marketCap": 76523771031.04,
      "volume24h": 13744958.18
    }
  ]
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={marketDataOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Market Data</h3>
							<p class="note">GET /api/v1/market</p>
						</div>
						{#if marketDataOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Returns paginated market data with filtering and sorting options.
						</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock text="GET https://catplay.org/api/v1/market" displayOnly={true} />
						</div>
						<div class="stack">
							<h4 class="copy-2">Query Parameters</h4>
							<div class="box-2">
								<div class="api-stack">
									<div>
										<code class="code">search</code> - Search by coin name or symbol
									</div>
									<div>
										<code class="code">sortBy</code> - Sort field: marketCap, currentPrice,
										change24h, volume24h, createdAt (default: marketCap)
									</div>
									<div>
										<code class="code">sortOrder</code> - Sort order: asc, desc (default:
										desc)
									</div>
									<div>
										<code class="code">priceFilter</code> - Price range: all, under1,
										1to10, 10to100, over100 (default: all)
									</div>
									<div>
										<code class="code">changeFilter</code> - Change filter: all, gainers,
										losers, hot, wild (default: all)
									</div>
									<div>
										<code class="code">page</code> - Page number (default: 1)
									</div>
									<div>
										<code class="code">limit</code> - Items per page, max 100 (default:
										12)
									</div>
								</div>
							</div>
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "coins": [
    {
      "symbol": "TEST",
      "name": "Test",
      "icon": "coins/test.webp",
      "currentPrice": 76.52377103,
      "marketCap": 76523771031.04,
      "volume24h": 13744958.18,
      "change24h": 7652377003.1039,
      "createdAt": "2025-06-24T16:18:51.278Z",
      "creatorName": "FaceDev"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 12,
  "totalPages": 13
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={coinDetailsOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Coin Details</h3>
							<p class="note">GET /api/v1/coin/&lbrace;symbol&rbrace;</p>
						</div>
						{#if coinDetailsOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Returns detailed information about a specific coin including price history.
						</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock
								text="GET https://catplay.org/api/v1/coin/&lbrace;symbol&rbrace;"
								displayOnly={true}
							/>
						</div>
						<div class="stack">
							<h4 class="copy-2">Parameters</h4>
							<div class="box-2">
								<div class="api-stack">
									<div>
										<code class="code">symbol</code> - Coin symbol (e.g., "TEST")
									</div>
									<div>
										<code class="code">timeframe</code> - Optional. Chart timeframe:
										1m, 5m, 15m, 1h, 4h, 1d (default: 1m)
									</div>
								</div>
							</div>
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "coin": {
    "id": 2668,
    "name": "Test",
    "symbol": "TEST",
    "icon": "coins/test.webp",
    "currentPrice": 76.70938996,
    "marketCap": 76709389959.04,
    "volume24h": 13764558.38,
    "change24h": 7670938895.9045,
    "poolCoinAmount": 114176.23963001,
    "poolBaseCurrencyAmount": 8758389.68983547,
    "circulatingSupply": 1000000000,
    "initialSupply": 1000000000,
    "isListed": true,
    "createdAt": "2025-06-24T16:18:51.278Z",
    "creatorId": 1,
    "creatorName": "FaceDev",
    "creatorUsername": "facedev",
    "creatorBio": "the one and only",
    "creatorImage": "avatars/1.jpg"
  },
  "candlestickData": [
    {
      "time": 1750805760,
      "open": 74.96948181,
      "high": 74.96948181,
      "low": 74.96948181,
      "close": 74.96948181
    }
  ],
  "volumeData": [
    {
      "time": 1750805760,
      "volume": 1234.56
    }
  ],
  "timeframe": "1m"
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={holdersOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Coin Holders</h3>
							<p class="note">
								GET /api/v1/holders/&lbrace;symbol&rbrace;
							</p>
						</div>
						{#if holdersOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Returns the top 50 holders of a specific coin.
						</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock
								text="GET https://catplay.org/api/v1/holders/&lbrace;symbol&rbrace;"
								displayOnly={true}
							/>
						</div>
						<div class="stack">
							<h4 class="copy-2">Parameters</h4>
							<div class="box-2">
								<div class="api-stack">
									<div>
										<code class="code">symbol</code> - Coin symbol (e.g., "TEST")
									</div>
									<div>
										<code class="code">limit</code> - Number of holders to return, max
										200 (default: 50)
									</div>
								</div>
							</div>
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "coinSymbol": "TEST",
  "totalHolders": 50,
  "circulatingSupply": 1000000000,
  "poolInfo": {
    "coinAmount": 114176.23963001,
    "baseCurrencyAmount": 8758389.68983547,
    "currentPrice": 76.70938996
  },
  "holders": [
    {
      "rank": 1,
      "userId": 1,
      "username": "facedev",
      "name": "FaceDev",
      "image": "avatars/1.jpg",
      "quantity": 999883146.4679264,
      "percentage": 99.98831464679265,
      "liquidationValue": 4368219.41924125
    }
  ]
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={hopiumOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Prediction Markets (Hopium)</h3>
							<p class="note">GET /api/v1/hopium</p>
						</div>
						{#if hopiumOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Returns prediction market questions with pagination and filtering options.
						</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock text="GET https://catplay.org/api/v1/hopium" displayOnly={true} />
						</div>
						<div class="stack">
							<h4 class="copy-2">Query Parameters</h4>
							<div class="box-2">
								<div class="api-stack">
									<div>
										<code class="code">status</code> - Filter by status: ACTIVE, RESOLVED,
										CANCELLED, ALL (default: ACTIVE)
									</div>
									<div>
										<code class="code">page</code> - Page number (default: 1)
									</div>
									<div>
										<code class="code">limit</code> - Items per page, max 100 (default:
										20)
									</div>
								</div>
							</div>
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "questions": [
    {
      "id": 101,
      "question": "will elon musk tweet about catplay?",
      "status": "ACTIVE",
      "resolutionDate": "2025-07-25T10:39:19.612Z",
      "totalAmount": 4007.76,
      "yesAmount": 3634.65,
      "noAmount": 373.11,
      "yesPercentage": 90.69,
      "noPercentage": 9.31,
      "createdAt": "2025-06-25T10:39:19.613Z",
      "resolvedAt": null,
      "requiresWebSearch": true,
      "aiResolution": null,
      "creator": {
        "id": 3873,
        "name": "Example",
        "username": "example_user",
        "image": "avatars/example.png"
      },
      "userBets": null
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={hopiumDetailsOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<div class="part-9">
							<h3 class="figure">Get Prediction Market Details</h3>
							<p class="note">
								GET /api/v1/hopium/&lbrace;question_id&rbrace;
							</p>
						</div>
						{#if hopiumDetailsOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content">
						<p class="note">
							Returns detailed information about a specific prediction market question including
							recent bets and probability history.
						</p>
						<div class="stack">
							<h4 class="copy-2">Endpoint</h4>
							<Codeblock
								text="GET https://catplay.org/api/v1/hopium/&lbrace;question_id&rbrace;"
								displayOnly={true}
							/>
						</div>
						<div class="stack">
							<h4 class="copy-2">Parameters</h4>
							<div class="box-2">
								<div class="api-stack">
									<div>
										<code class="code">question_id</code> - Question ID (e.g., 101)
									</div>
								</div>
							</div>
						</div>
						<div class="stack">
							<h4 class="copy-2">Example Response</h4>
							<Codeblock
								text={`{
  "question": {
    "id": 101,
    "question": "will elon musk tweet about catplay?",
    "status": "ACTIVE",
    "resolutionDate": "2025-07-25T10:39:19.612Z",
    "totalAmount": 4007.76,
    "yesAmount": 3634.65,
    "noAmount": 373.11,
    "yesPercentage": 90.69,
    "noPercentage": 9.31,
    "createdAt": "2025-06-25T10:39:19.613Z",
    "resolvedAt": null,
    "requiresWebSearch": true,
    "aiResolution": null,
    "creator": {
      "id": 3873,
      "name": "Example",
      "username": "example_user",
      "image": "avatars/example.png"
    },
    "userBets": null,
    "recentBets": [
      {
        "id": 8066,
        "side": true,
        "amount": 3.84,
        "createdAt": "2025-06-25T14:59:54.201Z",
        "user": {
          "id": 5332,
          "name": "Example",
          "username": "example_bettor",
          "image": "avatars/example_bettor.webp"
        }
      }
    ]
  },
  "probabilityHistory": [
    {
      "time": 1750805760,
      "value": 50.0
    },
    {
      "time": 1750805820,
      "value": 65.2
    }
  ]
}`}
								displayOnly={true}
							/>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={rateLimitingOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<h3 class="figure">Rate Limiting</h3>
						{#if rateLimitingOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content-2">
						<div class="box-3">
							<div class="api-stack-2">
								<div>
									• <strong>Daily limit:</strong>
									{maxDailyRequests.toLocaleString()} requests per day
								</div>
								<div>• <strong>Cost:</strong> 1 credit per API call</div>
								<div>
									• <strong>Error response:</strong> 429 Too Many Requests when limit exceeded
								</div>
								<div>• <strong>Reset:</strong> Daily limits reset every 24 hours</div>
							</div>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>

				<Collapsible.Root bind:open={errorResponsesOpen}>
					<Collapsible.Trigger
						class="api-collapsible-trigger"
					>
						<h3 class="figure">Error Responses</h3>
						{#if errorResponsesOpen}
							<HugeiconsIcon icon={ArrowDown01Icon} class="icon-16" />
						{:else}
							<HugeiconsIcon icon={ArrowRight01Icon} class="icon-16" />
						{/if}
					</Collapsible.Trigger>
					<Collapsible.Content class="api-collapsible-content-3">
						<h4 class="copy-2">Common Error Codes</h4>
						<div class="box-3">
							<div class="api-stack-2">
								<div>
									• <code class="code">400</code> - Bad Request (invalid parameters)
								</div>
								<div>
									• <code class="code">401</code> - Unauthorized (invalid or missing
									API key)
								</div>
								<div>
									• <code class="code">404</code> - Not Found (coin/question doesn't
									exist)
								</div>
								<div>
									• <code class="code">429</code> - Too Many Requests (rate limit exceeded)
								</div>
								<div>• <code class="code">500</code> - Internal Server Error</div>
							</div>
						</div>
					</Collapsible.Content>
				</Collapsible.Root>
			</CardContent>
		</Card>
	{/if}
</div>

<style>
	:global(.api-card-content) {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding-block: 3rem;
	}

	:global(.api-icon-48) {
		margin-bottom: 1rem;
		height: 3rem;
		width: 3rem;
		color: var(--muted-foreground);
	}

	.note-8 {
		margin-bottom: 1rem;
		text-align: center;
		color: var(--muted-foreground);
	}

	:global(.api-progress) {
		height: 0.5rem;
	}

	.bar-7 {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
	}

	:global(.api-collapsible-trigger) {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: space-between;
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	@media (hover: hover) {
		:global(.api-collapsible-trigger:hover) {
			background-color: color-mix(in oklab, var(--muted) 50%, transparent);
		}
	}

	:global(.api-collapsible-content) {
		padding: 1rem;
	}

	:global(:where(.api-collapsible-content > :not(:last-child))) {
		margin-bottom: 0.75rem;
	}

	.part-9 {
		text-align: left;
	}

	.code {
		border-radius: 0.25rem;
		background-color: var(--muted);
		padding-inline: 0.25rem;
	}

	.box {
		border-radius: var(--radius);
		border-style: solid;
		border-width: 1px;
		background-color: color-mix(in oklab, var(--muted) 30%, transparent);
		padding: 0.75rem;
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(.api-list) {
		margin-top: 0.25rem;
		list-style-position: inside;
		list-style-type: disc;
		color: var(--muted-foreground);
	}

	:global(:where(.api-list > :not(:last-child))) {
		margin-bottom: 0.125rem;
	}

	.note-9 {
		margin-top: 0.5rem;
		color: var(--muted-foreground);
	}

	.box-2 {
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		padding: 0.75rem;
	}

	:global(.api-stack) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.api-stack > :not(:last-child))) {
		margin-bottom: 0.25rem;
	}

	:global(.api-collapsible-content-2) {
		padding: 1rem;
	}

	.box-3 {
		border-radius: var(--radius-md);
		border-style: solid;
		border-width: 1px;
		padding: 1rem;
	}

	:global(.api-stack-2) {
		font-size: 0.875rem;
		line-height: 1.4286;
	}

	:global(:where(.api-stack-2 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}

	:global(.api-collapsible-content-3) {
		padding: 1rem;
	}

	:global(:where(.api-collapsible-content-3 > :not(:last-child))) {
		margin-bottom: 0.5rem;
	}
</style>
