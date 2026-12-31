import type { FieldValue, Timestamp } from '../../vendor/firebasejs/firebase-firestore.js';
import type { StoredStallionScore } from './stallion-score.js';

/**
 * Represents a simplified horse record stored in Firestore.
 */
export interface StoredHorse {
    id: number;
    name: string;
    sireId: number | null;
    damId: number | null;
    retired: boolean;
    stallionScore: StoredStallionScore | null;
    lastModified: Timestamp | FieldValue;
}