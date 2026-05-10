export const COUPLE = {
  a: 'Giovana',
  b: 'Vitor',
  short: 'G & V',
  date: '24.05.2026',
  dateLong: '24 de maio de 2026',
  city: 'Pirenópolis · GO',
  slug: 'giovana-vitor',
  email: 'casalgv@email.com',
  daysLeft: 18,
};

export type EventRow = {
  id: string;
  slug: string;
  coupleA: string;
  coupleB: string;
  date: string;
  dateLong: string;
  city: string;
  status: 'draft' | 'active' | 'archived';
  photos: number;
  videos: number;
  guests?: number;
  storageGB: number;
  driveFolder: string;
  options: { videos: boolean; namedMessages: boolean; publicGallery: boolean };
};

export const MOCK_EVENT: EventRow = {
  id: 'evt_giovana_vitor_2026',
  slug: COUPLE.slug,
  coupleA: COUPLE.a,
  coupleB: COUPLE.b,
  date: '2026-05-24',
  dateLong: COUPLE.dateLong,
  city: COUPLE.city,
  status: 'active',
  photos: 0,
  videos: 0,
  storageGB: 0,
  driveFolder: 'MarryBox / Giovana & Vitor — 24.05.2026',
  options: { videos: true, namedMessages: false, publicGallery: false },
};

// TODO(supabase): swap stubs for the real client when schema is ready.
export const api = {
  async signInWithGoogle() {
    return { ok: true };
  },
  async signInWithEmail(_email: string) {
    return { ok: true };
  },
  async listEvents(): Promise<EventRow[]> {
    return [MOCK_EVENT];
  },
  async getEvent(_id: string): Promise<EventRow> {
    return MOCK_EVENT;
  },
  async createEvent(payload: Partial<EventRow>): Promise<EventRow> {
    return { ...MOCK_EVENT, ...payload, id: 'evt_' + Date.now() };
  },
  async uploadCapture(
    _eventSlug: string,
    _file: File,
    _meta: { guestName?: string },
  ) {
    await new Promise((r) => setTimeout(r, 1200));
    return { ok: true, fileId: 'IMG_' + Math.floor(Math.random() * 9999) };
  },
};
