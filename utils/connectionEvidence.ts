export type ConnectionActivity = {
  success: boolean
  profile?: { id: number; isActive: boolean }
  lastCheckInAt?: string | null
  checkIns?: { id: number; createdAt: string; summary: string | null }[]
}

export function connectionEvidence(
  activity: ConnectionActivity,
  profileId: number,
  challenge: string,
) {
  if (!activity.success || activity.profile?.id !== profileId || !activity.profile.isActive) {
    throw new Error('Agent activity unavailable')
  }
  const matched = challenge
    ? (activity.checkIns ?? []).find(row =>
        // The challenge carries a random UUID, so containment is still unforgeable and
        // tolerates agents that wrap the summary in quotes or add punctuation.
        !!row.summary?.includes(challenge) && Number.isFinite(Date.parse(row.createdAt)),
      )
    : undefined
  return {
    lastCheckInAt: activity.lastCheckInAt && Number.isFinite(Date.parse(activity.lastCheckInAt))
      ? activity.lastCheckInAt : null,
    verifiedAt: matched?.createdAt ?? null,
  }
}
