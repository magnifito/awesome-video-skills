import type { AssetManifest, ClaimsRegister, ProjectBrief } from '../../contracts/src/index.js';

export interface PolicyViolation {
  code: string;
  category: 'rights' | 'claims' | 'budget' | 'security';
  message: string;
  item_id?: string;
}

export class PolicyChecker {
  /**
   * Verify all assets in the project manifest have approved rights.
   */
  static checkAssets(
    manifest: AssetManifest,
    client: string,
    context?: { channel?: string; territory?: string }
  ): PolicyViolation[] {
    const violations: PolicyViolation[] = [];

    for (const asset of manifest.assets) {
      if (asset.status !== 'approved') {
        violations.push({
          code: 'ASSET_STATUS_INVALID',
          category: 'rights',
          message: `Asset '${asset.asset_id}' has status '${asset.status}' (must be 'approved'). Evidence: ${asset.rights_evidence}`,
          item_id: asset.asset_id
        });
      }

      if (asset.consent_obtained !== true) {
        violations.push({
          code: 'ASSET_CONSENT_MISSING',
          category: 'rights',
          message: `Asset '${asset.asset_id}' does not have consent_obtained: true`,
          item_id: asset.asset_id
        });
      }

      if (asset.validity_until) {
        const expiryMs = new Date(asset.validity_until).getTime();
        if (Number.isNaN(expiryMs)) {
          // An unparseable expiry must never be treated as "still valid".
          violations.push({
            code: 'ASSET_EXPIRY_INVALID',
            category: 'rights',
            message: `Asset '${asset.asset_id}' has an invalid validity_until date: '${asset.validity_until}'`,
            item_id: asset.asset_id
          });
        } else if (expiryMs < Date.now()) {
          violations.push({
            code: 'ASSET_EXPIRED',
            category: 'rights',
            message: `Asset '${asset.asset_id}' expired on ${asset.validity_until}`,
            item_id: asset.asset_id
          });
        }
      }

      const permittedClients = asset.permitted.client;
      if (permittedClients !== 'all' && permittedClients !== client) {
        violations.push({
          code: 'ASSET_CLIENT_MISMATCH',
          category: 'rights',
          message: `Asset '${asset.asset_id}' is restricted to client '${permittedClients}', not '${client}'`,
          item_id: asset.asset_id
        });
      }

      if (context?.channel) {
        const channels = asset.permitted.channels.map(c => c.toLowerCase());
        const wanted = context.channel.toLowerCase();
        if (!channels.includes('all') && !channels.includes(wanted)) {
          violations.push({
            code: 'ASSET_CHANNEL_MISMATCH',
            category: 'rights',
            message: `Asset '${asset.asset_id}' is not permitted for channel '${context.channel}' (permitted: ${asset.permitted.channels.join(', ')})`,
            item_id: asset.asset_id
          });
        }
      }

      if (context?.territory) {
        const territories = asset.permitted.territories.map(t => t.toLowerCase());
        const wanted = context.territory.toLowerCase();
        if (!territories.includes('all') && !territories.includes('worldwide') && !territories.includes(wanted)) {
          violations.push({
            code: 'ASSET_TERRITORY_MISMATCH',
            category: 'rights',
            message: `Asset '${asset.asset_id}' is not permitted in territory '${context.territory}' (permitted: ${asset.permitted.territories.join(', ')})`,
            item_id: asset.asset_id
          });
        }
      }
    }

    return violations;
  }

  /**
   * Check budget constraints:
   * A zero external-media budget prevents paid media-provider calls and fallbacks,
   * and any positive budget cannot be exceeded.
   */
  static checkExternalMediaBudget(brief: ProjectBrief, attemptedCallCost: number): PolicyViolation[] {
    const violations: PolicyViolation[] = [];
    if (brief.budgets.media_budget_usd === 0 && attemptedCallCost > 0) {
      violations.push({
        code: 'MEDIA_BUDGET_ZERO_VIOLATION',
        category: 'budget',
        message: `Attempted external paid media call costing $${attemptedCallCost}, but media_budget_usd is 0.00`
      });
    } else if (attemptedCallCost > brief.budgets.media_budget_usd) {
      violations.push({
        code: 'MEDIA_BUDGET_EXCEEDED',
        category: 'budget',
        message: `Attempted external paid media call costing $${attemptedCallCost}, exceeding media_budget_usd of $${brief.budgets.media_budget_usd.toFixed(2)}`
      });
    }
    return violations;
  }

  /**
   * Check that all claims referenced in scenes exist in the claims register and have not expired.
   */
  static checkClaims(
    referencedClaimIds: string[],
    register: ClaimsRegister,
    projectLocale: string
  ): PolicyViolation[] {
    const violations: PolicyViolation[] = [];
    const claimMap = new Map(register.claims.map(c => [c.claim_id, c]));

    for (const claimId of referencedClaimIds) {
      const claim = claimMap.get(claimId);
      if (!claim) {
        violations.push({
          code: 'CLAIM_NOT_FOUND',
          category: 'claims',
          message: `Referenced claim '${claimId}' not found in approved claims register`,
          item_id: claimId
        });
        continue;
      }

      if (claim.locale !== projectLocale) {
        violations.push({
          code: 'CLAIM_LOCALE_MISMATCH',
          category: 'claims',
          message: `Claim '${claimId}' has locale '${claim.locale}', expected '${projectLocale}'`,
          item_id: claimId
        });
      }

      if (claim.expiry) {
        const expiryMs = new Date(claim.expiry).getTime();
        if (Number.isNaN(expiryMs)) {
          violations.push({
            code: 'CLAIM_EXPIRY_INVALID',
            category: 'claims',
            message: `Claim '${claimId}' has an invalid expiry date: '${claim.expiry}'`,
            item_id: claimId
          });
        } else if (expiryMs < Date.now()) {
          violations.push({
            code: 'CLAIM_EXPIRED',
            category: 'claims',
            message: `Claim '${claimId}' expired on ${claim.expiry}`,
            item_id: claimId
          });
        }
      }
    }

    return violations;
  }
}

