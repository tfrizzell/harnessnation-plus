// src/types/web.d.ts
import Events, { EventType } from '../../lib/events';
import { regexEscape } from '../../lib/utils';

export { }

declare global {
    interface Window {
        Events: typeof Events,
        EventType: typeof EventType,
        regexEscape: typeof regexEscape,
    }
}