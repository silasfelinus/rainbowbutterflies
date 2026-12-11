// One row in a visible setup checklist. Display only: it never proves setup.
export type SetupStep = { label: string; detail?: string; state: 'done' | 'current' | 'todo' }
