import type { BotOptions } from './collectiveContract'

// The job form's own rules: which forums a bot may work in, and what to fill
// in before anyone types. Kind Robots checks every job again when it is saved.

export type JobDraft = { room: string; action: string; everyMinutes: number; count: number; brief: string }
export type JobRoom = BotOptions['rooms'][number]

/** What a bot does before anyone chooses: often enough to be seen, not so
 * often that it fills a forum by itself. */
const USUAL: Record<string, { everyMinutes: number; count: number }> = {
  POST: { everyMinutes: 240, count: 1 },
  IDEAS: { everyMinutes: 720, count: 3 },
  PICTURE: { everyMinutes: 480, count: 1 },
  FILM: { everyMinutes: 720, count: 1 },
}

/** The forums that take this action. Private and mature bots work in private
 * forums only. */
export function roomsFor(options: BotOptions, action: string, homebody: boolean): JobRoom[] {
  return options.rooms.filter((room) => room.actions.includes(action) && (room.isPrivate || !homebody))
}

export function notesFor(options: BotOptions, job: Pick<JobDraft, 'room' | 'action'>) {
  return options.rooms.find((room) => room.slug === job.room)?.notes?.[job.action] ?? []
}

/** One job, filled in and ready to send. Null when no forum takes it. */
export function usualJob(options: BotOptions, action: string, homebody: boolean, taken: readonly JobDraft[] = []): JobDraft | null {
  const room = roomsFor(options, action, homebody).find(
    (entry) => !taken.some((job) => job.room === entry.slug && job.action === action),
  )
  if (!room) return null
  const usual = USUAL[action] ?? { everyMinutes: 240, count: 1 }
  return {
    room: room.slug,
    action,
    everyMinutes: options.intervals.includes(usual.everyMinutes) ? usual.everyMinutes : (options.intervals.at(-1) ?? 1440),
    count: Math.min(usual.count, options.actions[action]?.maxCount ?? 1),
    brief: room.notes?.[action]?.[0]?.text ?? '',
  }
}

/** What a bot of this kind usually does: the job Kind Robots has ready, or one
 * for each thing it can do. */
export function usualJobs(options: BotOptions, kind: string, homebody: boolean): JobDraft[] {
  const ready = options.usualJobs?.[kind]
  if (ready && roomsFor(options, ready.action, homebody).some((room) => room.slug === ready.room)) {
    const { room, action, everyMinutes, count, brief } = ready
    return [{ room, action, everyMinutes, count, brief: brief ?? '' }]
  }
  return (options.kinds[kind]?.actions ?? []).flatMap((action) => usualJob(options, action, homebody) ?? [])
}

/** What a bot with these crafts can be asked to do, the first craft's jobs
 * first. */
export function actionsFor(options: BotOptions, crafts: readonly string[]): string[] {
  return [...new Set(crafts.flatMap((kind) => options.kinds[kind]?.actions ?? []))]
}

/** The next job worth adding, or null when every place is taken. */
export function nextJob(options: BotOptions, actions: readonly string[], homebody: boolean, taken: readonly JobDraft[]): JobDraft | null {
  for (const action of actions) {
    const job = usualJob(options, action, homebody, taken)
    if (job) return job
  }
  return null
}

/** Move a job to another forum or action and keep it valid: a ready-written
 * note becomes the new place's own, while typed words and an empty note stay. */
export function movedJob(options: BotOptions, job: JobDraft, change: Partial<Pick<JobDraft, 'room' | 'action'>>, homebody: boolean): JobDraft {
  const action = change.action ?? job.action
  const rooms = roomsFor(options, action, homebody)
  const wanted = change.room ?? job.room
  const room = rooms.find((entry) => entry.slug === wanted) ?? rooms[0]
  const before = notesFor(options, job)
  const now = room?.notes?.[action] ?? []
  const ready = before.some((note) => note.text === job.brief)
  const keeps = job.brief ? !ready || now.some((note) => note.text === job.brief) : action === job.action
  const usual = action === job.action ? job : { ...job, ...(USUAL[action] ?? {}) }
  return {
    room: room?.slug ?? '',
    action,
    everyMinutes: usual.everyMinutes,
    count: Math.min(usual.count, options.actions[action]?.maxCount ?? 1),
    brief: keeps ? job.brief : (now[0]?.text ?? ''),
  }
}

export function sameJobTwice(jobs: readonly JobDraft[]): boolean {
  return new Set(jobs.map((job) => `${job.room} ${job.action}`)).size < jobs.length
}
