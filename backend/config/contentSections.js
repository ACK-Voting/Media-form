// Registry of every editable content section.
//
// `kind`      'list'      -> many items, each its own document
//             'singleton' -> exactly one document (itemId '_singleton')
// `public`    served by the unauthenticated GET /api/content
// `scopable`  a ministry_admin may edit items belonging to their ministries
//
// Public visibility is an explicit opt-in rather than a denylist, so a section
// added later is private until someone deliberately publishes it. That matters
// because the inbox sections (prayer requests, contact messages) live in the
// same collection shape and must never leak.

const SECTIONS = {
  events:           { kind: 'list',      public: true,  scopable: true  },
  gallery:          { kind: 'list',      public: true,  scopable: true  },
  announcements:    { kind: 'list',      public: true,  scopable: false },
  ministries:       { kind: 'list',      public: true,  scopable: true  },
  ministryPosts:    { kind: 'list',      public: true,  scopable: true  },

  // Ministry leaders' and committee members' personal mobile numbers, one
  // document per ministry keyed by its slug.
  //
  // Deliberately NOT part of the `ministries` section, even though it is the
  // same subject. `ministries` is public, so a phone number stored there would
  // be served by the unauthenticated content API and embedded in the HTML of
  // every page, whether or not any component rendered it. Keeping the numbers
  // in a section that is never published is the only version of "staff can see
  // it, visitors cannot" that actually holds. Names stay on the public record;
  // only the numbers live here.
  ministryContacts: { kind: 'list',      public: false, scopable: true  },
  leadership:       { kind: 'list',      public: true,  scopable: false },
  resources:        { kind: 'list',      public: true,  scopable: false },
  staff:            { kind: 'list',      public: true,  scopable: false },
  opportunities:    { kind: 'list',      public: true,  scopable: false },

  giving:           { kind: 'singleton', public: true,  scopable: false },
  contactInfo:      { kind: 'singleton', public: true,  scopable: false },
  staffDepartments: { kind: 'singleton', public: true,  scopable: false },
  home:             { kind: 'singleton', public: true,  scopable: false },
  history:          { kind: 'singleton', public: true,  scopable: false },
  // The daily prayer themes and the prayer meeting times, which were hardcoded
  // in app/prayer/page.tsx. Note this is the prayer *page copy* — the requests
  // themselves are inbox records and are never public.
  prayerPage:       { kind: 'singleton', public: true,  scopable: false },
  // The words on /ministries that are not a ministry: the hero, the three
  // section intros and the "How to Get Involved" steps. Those steps assert how
  // joining actually works — "just show up on their scheduled meeting day",
  // "fill out a quick interest form" — which is a claim about the cathedral
  // that belonged in the office's hands, not in a component.
  ministriesPage:   { kind: 'singleton', public: true,  scopable: false },

  // The Sunday service leaflet and the notices sheet the secretary prints each
  // week. Deliberately NOT public: the leaflet carries each service's collection
  // figures and the personal mobile numbers of ~20 cell-group coordinators.
  // One document per Sunday; `programmeStanding` holds the parts that rarely
  // change (activity schedule, cell-group zones, vision/mission, office details).
  programmes:        { kind: 'list',      public: false, scopable: false },
  programmeStanding: { kind: 'singleton', public: false, scopable: false },
};

const PUBLIC_SECTIONS = Object.keys(SECTIONS).filter((s) => SECTIONS[s].public);

function isSection(name) {
  return Object.prototype.hasOwnProperty.call(SECTIONS, name);
}

function isSingleton(name) {
  return SECTIONS[name]?.kind === 'singleton';
}

// Reject prototype-pollution and Mongo-operator keys anywhere in the payload.
// We deliberately do not enforce a per-section field allowlist: the frontend
// TypeScript types are the content contract, and duplicating them here would
// mean every new field needs a matching backend edit or it is silently dropped.
const FORBIDDEN_KEY = /^(\$|__proto__$|constructor$|prototype$)/;
const MAX_DEPTH = 8;

function sanitize(value, depth = 0) {
  if (depth > MAX_DEPTH) {
    throw new Error('Content payload nested too deeply');
  }
  if (Array.isArray(value)) {
    return value.map((v) => sanitize(v, depth + 1));
  }
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    const out = {};
    for (const [key, v] of Object.entries(value)) {
      if (FORBIDDEN_KEY.test(key)) continue;
      out[key] = sanitize(v, depth + 1);
    }
    return out;
  }
  return value;
}

// Fields the server owns. If a client echoes them back inside `data` they are
// dropped, so a stored item can't shadow its own metadata.
const RESERVED = ['id', 'published', 'ministrySlug', 'updatedAt', 'updatedBy', 'version'];

function stripReserved(data) {
  const out = { ...data };
  for (const key of RESERVED) delete out[key];
  return out;
}

module.exports = { SECTIONS, PUBLIC_SECTIONS, isSection, isSingleton, sanitize, stripReserved };
