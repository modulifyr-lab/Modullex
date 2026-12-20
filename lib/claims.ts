// ─────────────────────────────────────────────
// Modullex — Owner-Confirmed Feature & Status Flags
// Unconfirmed promises default to false until the owner explicitly flips them on.
// ─────────────────────────────────────────────

export type PlanningBordReleaseStatus = 'beta' | 'available'

/**
 * Defaults to 'beta'. Flip to 'available' only when The Planning Bord is ready for general sale.
 */
export const PLANNING_BORD_STATUS: PlanningBordReleaseStatus =
  process.env.NEXT_PUBLIC_PLANNING_BORD_STATUS === 'available' ? 'available' : 'beta'

export const PRODUCT_STATUS_FLAGS = {
  stockbill: 'available' as const,
  'planning-bord': PLANNING_BORD_STATUS,
}

/**
 * Owner-confirmed claims & service promises.
 * Anything not confirmed in the product/service contract MUST remain false.
 */
export const CLAIMS = {
  // Service & onboarding promises (all default false)
  guidedSetup: process.env.CLAIM_GUIDED_SETUP === 'true',
  dedicatedDeployment: process.env.CLAIM_DEDICATED_DEPLOYMENT === 'true',
  priorityEngineeringSupport: process.env.CLAIM_PRIORITY_SUPPORT === 'true',
  whatsappOnboarding: process.env.CLAIM_WHATSAPP_ONBOARDING === 'true',
  printerSetupAssistance: process.env.CLAIM_PRINTER_SETUP === 'true',
  csvMigrationService: process.env.CLAIM_CSV_MIGRATION === 'true',
  customTemplateService: process.env.CLAIM_CUSTOM_TEMPLATES === 'true',
  onSiteNepalSetup: process.env.CLAIM_ONSITE_SETUP === 'true',

  // Product / installer / update claims (only show what owner confirmed)
  autoUpdaterInApp: process.env.CLAIM_AUTO_UPDATER === 'true',
  stockbillMacBuildConfirmed: process.env.CLAIM_STOCKBILL_MAC === 'true',
  stockbillLinuxBuildConfirmed: process.env.CLAIM_STOCKBILL_LINUX === 'true',
  planningBordPortableConfirmed: process.env.CLAIM_PB_PORTABLE === 'true',
  stockbillWebDemoConfirmed: process.env.CLAIM_STOCKBILL_WEB_DEMO === 'true',

  // Legal/commercial copy (default false unless confirmed by lawyer/owner)
  automatedTaxInvoicesConfirmed: process.env.CLAIM_AUTOMATED_TAX_INVOICES === 'true',
} as const
