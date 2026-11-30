import {
    HISTORY_ACTION_LABELS,
    isPastDate,
    statusCopy,
    statusExplanation,
    toDisplayDate,
    toIsoDate,
    todayIsoDate
} from './document-labels';

describe('document-labels date and status helpers', () => {
    it('converts between stored and displayed dates', () => {
        expect(toDisplayDate('2026-05-31')).toBe('31/05/2026');
        expect(toDisplayDate('no es fecha')).toBe('no es fecha');
        expect(toDisplayDate(null)).toBe('');
        expect(toIsoDate('31/05/2026')).toBe('2026-05-31');
        expect(toIsoDate(' 1/6/2025 ')).toBe('2025-06-01');
        expect(toIsoDate('2026-05-31')).toBe('2026-05-31');
        expect(toIsoDate('mañana')).toBe('mañana');
    });

    it('detects past dates against today', () => {
        expect(todayIsoDate(new Date(2026, 10, 30))).toBe('2026-11-30');
        expect(isPastDate('2026-05-31', '2026-11-30')).toBeTrue();
        expect(isPastDate('2026-11-30', '2026-11-30')).toBeFalse();
        expect(isPastDate(null, '2026-11-30')).toBeFalse();
    });

    it('explains provider outages differently from unreadable files', () => {
        const outage = { status: 'ILLEGIBLE' as const, extraction: { engine: 'gemini', model: 'm', durationMs: 1, error: 'No se pudo analizar el documento (servicio de IA no disponible). (HTTP 429)' } };
        const blurry = { status: 'ILLEGIBLE' as const, extraction: { engine: 'gemini', model: 'm', durationMs: 1, error: 'Foto borrosa' } };

        expect(statusExplanation(outage)).toContain('Tu archivo está bien');
        expect(statusExplanation(blurry)).toContain('foto más nítida');
    });

    it('names superseded versions so the carrier understands why they are no longer reviewed', () => {
        expect(statusCopy('SUPERSEDED').label).toBe('Reemplazado');
        expect(statusCopy('SUPERSEDED').tone).toBe('neutral');
        expect(HISTORY_ACTION_LABELS['SUPERSEDED']).toContain('versión más nueva');
    });
});
