import {
  CIVIC_CATEGORIES,
  CIVIC_SUBCATEGORIES,
  DEPARTMENT_MAPPINGS,
  VERIFIED_DEPARTMENTS,
} from '../data/verifiedMaduraiData.ts';
import type {
  DepartmentMapping,
  RoutingResult,
  SeverityLevel,
  VerifiedDepartment,
} from '../types/domain.ts';

export interface RouteComplaintParams {
  categoryId: string;
  subcategoryId: string;
  title: string;
  description: string;
  localityName: string;
  landmark?: string;
  severity: SeverityLevel;
  highwayOverride?: boolean;
  departments?: VerifiedDepartment[];
  mappings?: DepartmentMapping[];
}

export function resolveOfficialDepartmentRoute(params: RouteComplaintParams): RoutingResult {
  const departments = params.departments ?? VERIFIED_DEPARTMENTS;
  const mappings = params.mappings ?? DEPARTMENT_MAPPINGS;

  const findDept = (id: string): VerifiedDepartment =>
    departments.find((d) => d.id === id) ?? departments[0]!;

  // 1. Explicit citizen highway override takes priority for road infrastructure outside inner municipal jurisdiction
  if (params.categoryId === 'roads' && params.highwayOverride) {
    const primaryDepartment = findDept('tn_highways');
    const escalationDepartment = findDept('tn_cm_helpline');
    return {
      primaryDepartment,
      escalationDepartment,
      matchedRule: mappings.find((m) => m.categoryId === 'roads' && m.departmentId === 'tn_highways') ?? null,
      usedHighwayOverride: true,
      ...buildBilingualSummaries(params, primaryDepartment),
    };
  }

  // 2. Look for subcategory-specific rule first, then category-level mappings sorted by priorityOrder
  const exactSubRules = mappings
    .filter((m) => m.categoryId === params.categoryId && m.subcategoryId === params.subcategoryId)
    .sort((a, b) => a.priorityOrder - b.priorityOrder);

  const categoryRules = mappings
    .filter((m) => m.categoryId === params.categoryId && m.subcategoryId === null)
    .sort((a, b) => a.priorityOrder - b.priorityOrder);

  const combinedRules = [...exactSubRules, ...categoryRules];
  const primaryRule = combinedRules[0] ?? null;
  const escalationRule = combinedRules.find((r) => r.departmentId !== primaryRule?.departmentId) ?? null;

  const primaryDepartment = primaryRule ? findDept(primaryRule.departmentId) : findDept('madurai_corp');
  const escalationDepartment = escalationRule
    ? findDept(escalationRule.departmentId)
    : primaryDepartment.id === 'tn_cm_helpline'
      ? null
      : findDept('tn_cm_helpline');

  return {
    primaryDepartment,
    escalationDepartment,
    matchedRule: primaryRule,
    usedHighwayOverride: false,
    ...buildBilingualSummaries(params, primaryDepartment),
  };
}

function buildBilingualSummaries(
  params: RouteComplaintParams,
  department: VerifiedDepartment,
): { formattedSummaryEn: string; formattedSummaryTa: string } {
  const category = CIVIC_CATEGORIES.find((c) => c.id === params.categoryId);
  const sub = CIVIC_SUBCATEGORIES.find((s) => s.id === params.subcategoryId);

  const formattedSummaryEn = [
    `[Civic Grievance Summary — Prepared via Madurai Connect]`,
    `Authority: ${department.nameEn}`,
    `Category: ${category?.nameEn ?? params.categoryId} / ${sub?.nameEn ?? params.subcategoryId}`,
    `Madurai Locality: ${params.localityName}${params.landmark ? ` (Landmark: ${params.landmark})` : ''}`,
    `Urgency: ${params.severity.toUpperCase()}`,
    `Title: ${params.title.trim()}`,
    `Details: ${params.description.trim()}`,
  ].join('\n');

  const formattedSummaryTa = [
    `[பொதுப் புகார் சுருக்கம் — மதுரை கனெக்ட்]`,
    `துறை: ${department.nameTa}`,
    `பிரிவு: ${category?.nameTa ?? params.categoryId} / ${sub?.nameTa ?? params.subcategoryId}`,
    `இடம் (மதுரை): ${params.localityName}${params.landmark ? ` (அடையாளம்: ${params.landmark})` : ''}`,
    `அவசர நிலை: ${params.severity.toUpperCase()}`,
    `தலைப்பு: ${params.title.trim()}`,
    `விளக்கம்: ${params.description.trim()}`,
  ].join('\n');

  return { formattedSummaryEn, formattedSummaryTa };
}
