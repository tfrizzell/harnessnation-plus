import type { FieldValue, Timestamp } from '../../vendor/firebasejs/firebase-firestore.js';
import type { StallionScore } from '../domain/stallion-score.js';

export interface StoredStallionScore extends StallionScore {
    lastModified: Timestamp | FieldValue;
}