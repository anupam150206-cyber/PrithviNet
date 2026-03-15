// PrithviNet scope middleware (Express style reference)
// Use this in Node/Express services to enforce role-based data boundaries.

export function scopeGuard(req, res, next) {
  const user = req.user;

  if (!user || !user.role) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.scopeFilter = {};
  req.stationFilter = {};

  if (user.role === 'INDUSTRY_USER') {
    req.scopeFilter = { industry_id: user.industry_id };
  }

  if (['REGIONAL_OFFICER', 'MONITORING_TEAM'].includes(user.role)) {
    req.scopeFilter = { district: user.district };
  }

  if (user.role === 'MONITORING_TEAM') {
    req.stationFilter = { station_ids: user.assigned_station_ids || [] };
  }

  next();
}

export function routePortalGuard(allowedPrefixes = []) {
  return (req, res, next) => {
    const role = req.user?.role;
    const path = req.path || '';

    const roleRoot = {
      SUPER_ADMIN: '/admin',
      REGIONAL_OFFICER: '/officer',
      MONITORING_TEAM: '/monitoring',
      INDUSTRY_USER: '/industry',
      CITIZEN: '/citizen',
    };

    const root = roleRoot[role] || '/citizen';

    const allowed = allowedPrefixes.some((prefix) => path.startsWith(prefix));
    if (!allowed) {
      return res.redirect(root);
    }

    next();
  };
}

export function buildScopedQuery(baseQuery = {}, req = {}) {
  const scoped = { ...baseQuery };
  if (req.scopeFilter?.district) scoped.district = req.scopeFilter.district;
  if (req.scopeFilter?.industry_id) scoped.industry_id = req.scopeFilter.industry_id;
  if (req.stationFilter?.station_ids?.length) scoped.station_id = { $in: req.stationFilter.station_ids };
  return scoped;
}
