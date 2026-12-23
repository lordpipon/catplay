import { db } from '$lib/server/db';
import {
	predictionQuestion,
	predictionBet,
	user,
	accountDeletionRequest,
	session,
	account,
	promoCodeRedemption,
	userPortfolio,
	commentLike,
	comment,
	transaction,
	coin,
	globalSetting,
	groupWallPost
} from '$lib/server/db/schema';
import { eq, and, lte, isNull } from 'drizzle-orm';
import { resolveQuestion, getCatplayData } from '$lib/server/ai';
import { deleteObject } from '$lib/server/s3';
import { createNotification } from '$lib/server/notification';
import { formatValue } from '$lib/utils';
import { UserFlags } from '$lib/data/flags';
import { env } from '$env/dynamic/private';

const BOOTSTRAP_MARKER = 'bootstrap_admin_done';

export async function bootstrapFirstAdmin() {
	const email = (env.BOOTSTRAP_ADMIN_EMAIL ?? '').trim().toLowerCase();
	if (!email) return;

	try {
		const [marker] = await db.select().from(globalSetting).where(eq(globalSetting.key, BOOTSTRAP_MARKER));
		if (marker) return;

		const [candidate] = await db
			.select({ id: user.id, flags: user.flags })
			.from(user)
			.where(eq(user.email, email))
			.limit(1);
		if (!candidate) return; // account not created yet; retry next tick

		const needed = UserFlags.IS_HEAD_ADMIN | UserFlags.IS_ADMIN;
		if ((BigInt(candidate.flags ?? 0) & needed) !== needed) {
			await db
				.update(user)
				.set({ flags: BigInt(candidate.flags ?? 0n) | needed })
				.where(eq(user.id, candidate.id));
			console.log(`[bootstrap] Granted head admin to ${email}`);
		}

		await db.insert(globalSetting).values({
			key: BOOTSTRAP_MARKER,
			value: new Date().toISOString()
		});
	} catch (error) {
		console.error('[bootstrap] Failed to bootstrap first admin:', error);
	}
}

export async function resolveExpiredQuestions() {
	const now = new Date();

	try {
		const expiredQuestions = await db
			.select({
				id: predictionQuestion.id,
				question: predictionQuestion.question,
				requiresWebSearch: predictionQuestion.requiresWebSearch,
				totalYesAmount: predictionQuestion.totalYesAmount,
				totalNoAmount: predictionQuestion.totalNoAmount
			})
			.from(predictionQuestion)
			.where(
				and(
					eq(predictionQuestion.status, 'ACTIVE'),
					lte(predictionQuestion.resolutionDate, now),
					isNull(predictionQuestion.aiResolution)
				)
			);

		console.log(`Found ${expiredQuestions.length} questions to resolve`);

		for (const question of expiredQuestions) {
			try {
				console.log(`Resolving question: ${question.question}`);

				const catplayData = await getCatplayData(question.question);
				const resolution = await resolveQuestion(
					question.question,
					question.requiresWebSearch,
					catplayData
				);
				console.log('Resolution result:', resolution);
				if (env.DISCORD_WEBHOOK_URL) {
			// Formatting it exactly like your console output
				const discordMessage = `\`\`\`text
Resolving question: ${question.question}
Resolution result: {
  resolution: ${resolution.resolution},
  confidence: ${resolution.confidence},
  reasoning: "${resolution.reasoning}"
}
\`\`\``;
				try {
				await fetch(env.DISCORD_WEBHOOK_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ content: discordMessage })
				});
				} catch (err) {
					console.error('Failed to send Hopium resolution to Discord:', err);
				}
			}

				if (resolution.confidence < 50) {
					console.log(
						`Cancelling question ${question.id} due to low confidence: ${resolution.confidence}`
					);

					await db.transaction(async (tx) => {
						// Mark question as cancelled
						await tx
							.update(predictionQuestion)
							.set({
								status: 'CANCELLED',
								resolvedAt: now
							})
							.where(eq(predictionQuestion.id, question.id));

						// Get all bets for this question
						const bets = await tx
							.select({
								id: predictionBet.id,
								userId: predictionBet.userId,
								side: predictionBet.side,
								amount: predictionBet.amount
							})
							.from(predictionBet)
							.where(
								and(eq(predictionBet.questionId, question.id), isNull(predictionBet.settledAt))
							);

						const notificationsToCreate: Array<{
							userId: number;
							amount: number;
						}> = [];

						// Refund all bets
						for (const bet of bets) {
							const refundAmount = Number(bet.amount);

							// Mark bet as settled with full refund
							await tx
								.update(predictionBet)
								.set({
									actualWinnings: refundAmount.toFixed(8),
									settledAt: now
								})
								.where(eq(predictionBet.id, bet.id));

							// Refund the user
							if (bet.userId !== null) {
								const [userData] = await tx
									.select({ baseCurrencyBalance: user.baseCurrencyBalance })
									.from(user)
									.where(eq(user.id, bet.userId))
									.limit(1);

								if (userData) {
									const newBalance = Number(userData.baseCurrencyBalance) + refundAmount;
									await tx
										.update(user)
										.set({
											baseCurrencyBalance: newBalance.toFixed(8),
											updatedAt: now
										})
										.where(eq(user.id, bet.userId));
								}

								notificationsToCreate.push({
									userId: bet.userId,
									amount: refundAmount
								});
							}
						}

						// Create refund notifications for all users who had bets
						for (const notifData of notificationsToCreate) {
							const { userId, amount } = notifData;

							const title = 'Prediction skipped 🥀';
							const message = `You received a full refund of ${formatValue(amount)} for "${question.question}". We recommend predicting on more reliable questions!`;

							await createNotification(
								userId.toString(),
								'HOPIUM',
								title,
								message,
								`/hopium/${question.id}`
							);
						}
					});
					continue;
				}

				await db.transaction(async (tx) => {
					await tx
						.update(predictionQuestion)
						.set({
							status: 'RESOLVED',
							aiResolution: resolution.resolution,
							resolvedAt: now
						})
						.where(eq(predictionQuestion.id, question.id));

					const bets = await tx
						.select({
							id: predictionBet.id,
							userId: predictionBet.userId,
							side: predictionBet.side,
							amount: predictionBet.amount
						})
						.from(predictionBet)
						.where(and(eq(predictionBet.questionId, question.id), isNull(predictionBet.settledAt)));

					const totalPool = Number(question.totalYesAmount) + Number(question.totalNoAmount);
					const winningSideTotal = resolution.resolution
						? Number(question.totalYesAmount)
						: Number(question.totalNoAmount);

					const notificationsToCreate: Array<{
						userId: number;
						amount: number;
						winnings: number;
						won: boolean;
					}> = [];

					for (const bet of bets) {
						const won = bet.side === resolution.resolution;

						const winnings =
							won && winningSideTotal > 0 ? (totalPool / winningSideTotal) * Number(bet.amount) : 0;

						await tx
							.update(predictionBet)
							.set({
								actualWinnings: winnings.toFixed(8),
								settledAt: now
							})
							.where(eq(predictionBet.id, bet.id));

						if (won && winnings > 0 && bet.userId !== null) {
							const [userData] = await tx
								.select({ baseCurrencyBalance: user.baseCurrencyBalance })
								.from(user)
								.where(eq(user.id, bet.userId))
								.limit(1);

							if (userData) {
								const newBalance = Number(userData.baseCurrencyBalance) + winnings;
								await tx
									.update(user)
									.set({
										baseCurrencyBalance: newBalance.toFixed(8),
										updatedAt: now
									})
									.where(eq(user.id, bet.userId));
							}
						}

						if (bet.userId !== null) {
							notificationsToCreate.push({
								userId: bet.userId,
								amount: Number(bet.amount),
								winnings,
								won
							});
						}
					}

					// Create notifications for all users who had bets
					for (const notifData of notificationsToCreate) {
						const { userId, amount, winnings, won } = notifData;

						const title = won ? 'Prediction won! 🎉' : 'Prediction lost ;(';
						const message = won
							? `You won ${formatValue(winnings)} on "${question.question}"`
							: `You lost ${formatValue(amount)} on "${question.question}"`;

						await createNotification(
							userId.toString(),
							'HOPIUM',
							title,
							message,
							`/hopium/${question.id}`
						);
					}
				});
			} catch (error) {
				console.error(`Failed to resolve question ${question.id}:`, error);
			}
		}
	} catch (error) {
		console.error('Error in resolveExpiredQuestions:', error);
	}
}

export async function processAccountDeletions() {
	const now = new Date();

	try {
		const expiredRequests = await db
			.select()
			.from(accountDeletionRequest)
			.where(
				and(
					lte(accountDeletionRequest.scheduledDeletionAt, now),
					eq(accountDeletionRequest.isProcessed, false)
				)
			);

		console.log(`🗑️ Processing ${expiredRequests.length} expired account deletion requests`);

		for (const request of expiredRequests) {
			try {
				const [profile] = await db
					.select({ image: user.image })
					.from(user)
					.where(eq(user.id, request.userId));

				await db.transaction(async (tx) => {
					const userId = request.userId;

					await tx
						.update(groupWallPost)
						.set({ userId: null, content: '[deleted]', isDeleted: true })
						.where(eq(groupWallPost.userId, userId));

					await tx.update(transaction).set({ userId: null }).where(eq(transaction.userId, userId));

					await tx
						.update(comment)
						.set({ userId: null, content: '[deleted]', isDeleted: true })
						.where(eq(comment.userId, userId));

					await tx
						.update(predictionBet)
						.set({ userId: null })
						.where(eq(predictionBet.userId, userId));

					await tx
						.update(predictionQuestion)
						.set({ creatorId: null })
						.where(eq(predictionQuestion.creatorId, userId));

					await tx.update(coin).set({ creatorId: null }).where(eq(coin.creatorId, userId));

					await tx.delete(session).where(eq(session.userId, userId));
					await tx.delete(account).where(eq(account.userId, userId));
					await tx.delete(promoCodeRedemption).where(eq(promoCodeRedemption.userId, userId));
					await tx.delete(userPortfolio).where(eq(userPortfolio.userId, userId));
					await tx.delete(commentLike).where(eq(commentLike.userId, userId));

					await tx
						.update(accountDeletionRequest)
						.set({ isProcessed: true })
						.where(eq(accountDeletionRequest.id, request.id));

					await tx.delete(user).where(eq(user.id, userId));
				});

				if (profile?.image && !/^https?:/.test(profile.image)) {
					await deleteObject(profile.image).catch((e) =>
						console.error(`Could not delete the avatar of user ${request.userId}`, e)
					);
				}

				console.log(`✅ Successfully processed account deletion for user ID: ${request.userId}`);
			} catch (error: any) {
				console.error(
					`❌ Failed to process account deletion for user ID: ${request.userId}`,
					error
				);

				// Stays unprocessed so the next run tries again
				await db
					.update(accountDeletionRequest)
					.set({ reason: `FAILED: ${error.message}` })
					.where(eq(accountDeletionRequest.id, request.id));
			}
		}
	} catch (error) {
		console.error('Error processing account deletions:', error);
	}
}
