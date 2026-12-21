import type { Growth6State, HandoffEventRecord } from '../types/growth6';
import {
  INITIAL_PROMOTION_CHANNELS_30,
  INITIAL_ORG_ROLES_18,
  INITIAL_ORGANIZATIONS,
  INITIAL_LAUNCH_PLAN_30,
  INITIAL_GROWTH_GOALS,
} from '../data/growth6Seed';

const STORAGE_KEY_G6 = 'growth_os_6_state_v1';

function createInitialGrowth6State(): Growth6State {
  return {
    channels: structuredClone(INITIAL_PROMOTION_CHANNELS_30),
    orgRoles: structuredClone(INITIAL_ORG_ROLES_18),
    marketingPartners: [],
    organizations: structuredClone(INITIAL_ORGANIZATIONS),
    practicumEvents: [],
    clubMembers: [],
    corporateAccounts: [],
    handoffs: [],
    launchPlan30: structuredClone(INITIAL_LAUNCH_PLAN_30),
    launchTargets30: {
      marketingPartnersFound: 30,
      meaningfulTalks: 10,
      testPartners: 3,
      studiedBusinesses: 50,
      contactsMade: 20,
      demosDone: 10,
      pilotsStarted: 5,
      eventsHeld: 1,
    },
    growthGoals: structuredClone(INITIAL_GROWTH_GOALS),
    contentFactory: [],
    founderWeeklyHoursLogged: 0,
    opsWeeklyHoursLogged: 0,
  };
}

export const Growth6Store = {
  load(): Growth6State {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_G6);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Growth6State>;
        const defaults = createInitialGrowth6State();
        return {
          ...defaults,
          ...parsed,
          channels: Array.isArray(parsed.channels) && parsed.channels.length >= 30 ? parsed.channels : defaults.channels,
          orgRoles: Array.isArray(parsed.orgRoles) && parsed.orgRoles.length >= 18 ? parsed.orgRoles : defaults.orgRoles,
          organizations: Array.isArray(parsed.organizations) && parsed.organizations.length > 0 ? parsed.organizations : defaults.organizations,
          launchPlan30: Array.isArray(parsed.launchPlan30) && parsed.launchPlan30.length > 0 ? parsed.launchPlan30 : defaults.launchPlan30,
          growthGoals: Array.isArray(parsed.growthGoals) && parsed.growthGoals.length > 0 ? parsed.growthGoals : defaults.growthGoals,
          launchTargets30: { ...defaults.launchTargets30, ...(parsed.launchTargets30 || {}) },
        };
      }
    } catch {
      // fall through
    }
    const fresh = createInitialGrowth6State();
    this.save(fresh);
    return fresh;
  },

  save(state: Growth6State): void {
    try {
      window.localStorage.setItem(STORAGE_KEY_G6, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  },

  /**
   * Adds a handoff event with deduplication by dedupKey.
   */
  pushHandoff(state: Growth6State, item: Omit<HandoffEventRecord, 'id' | 'createdAt' | 'accepted' | 'completed'>): Growth6State {
    if (state.handoffs.some(h => h.dedupKey === item.dedupKey)) {
      return state;
    }
    const record: HandoffEventRecord = {
      ...item,
      id: `hf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      accepted: false,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    const next: Growth6State = {
      ...state,
      handoffs: [record, ...state.handoffs].slice(0, 200),
    };
    this.save(next);
    return next;
  },
};
