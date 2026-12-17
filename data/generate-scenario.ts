import fs from 'node:fs';
import path from 'node:path';
import type {
  PostureAction,
  SatelliteSpec,
  StormEvent,
  StormGroundTruthOutcome,
  StormLevel,
  SyntheticScenario,
} from '../shared/types.js';

export function buildSatellites(): SatelliteSpec[] {
  return [
    {
      id: 'MER-A01',
      name: 'Meridian Iris-1',
      bus_family: 'BUS-A',
      mission: 'High-Res Optical EO',
      orbital_shell_km: 515,
      inclination_deg: 97.4,
      drag_margin_days: 42,
      science_value_per_hour: 18,
      fuel_budget_kg: 14.2,
      orbit_phase_rad: 0.2,
      notes: 'Dual optical star-trackers; high imaging revenue loss during safe mode.',
    },
    {
      id: 'MER-A02',
      name: 'Meridian Iris-2',
      bus_family: 'BUS-A',
      mission: 'Multispectral Coastal EO',
      orbital_shell_km: 520,
      inclination_deg: 97.4,
      drag_margin_days: 44,
      science_value_per_hour: 16,
      fuel_budget_kg: 13.8,
      orbit_phase_rad: 1.75,
      notes: 'Shares Bus-A star-tracker baffle geometry with Iris-1.',
    },
    {
      id: 'MER-A03',
      name: 'Meridian Helios-Opt',
      bus_family: 'BUS-A',
      mission: 'Thermal Infrared Mapping',
      orbital_shell_km: 485,
      inclination_deg: 97.2,
      drag_margin_days: 28,
      science_value_per_hour: 19,
      fuel_budget_kg: 11.4,
      orbit_phase_rad: 3.3,
      notes: 'Cryocooler + Bus-A star-tracker; long recovery if attitude lock drops.',
    },
    {
      id: 'MER-A04',
      name: 'Meridian Survey-4',
      bus_family: 'BUS-A',
      mission: 'Hyperspectral Agriculture',
      orbital_shell_km: 540,
      inclination_deg: 97.6,
      drag_margin_days: 55,
      science_value_per_hour: 15,
      fuel_budget_kg: 15.0,
      orbit_phase_rad: 4.85,
      notes: 'Bus-A optical suite; sensitive to proton-induced star-tracker false stars.',
    },
    {
      id: 'MER-B01',
      name: 'Meridian Echo-1',
      bus_family: 'BUS-B',
      mission: 'X-Band SAR Radar',
      orbital_shell_km: 560,
      inclination_deg: 53.0,
      drag_margin_days: 64,
      science_value_per_hour: 22,
      fuel_budget_kg: 18.5,
      orbit_phase_rad: 0.55,
      notes: 'Rad-hardened attitude sensors; vulnerable only during active propulsion burns.',
    },
    {
      id: 'MER-B02',
      name: 'Meridian Echo-2',
      bus_family: 'BUS-B',
      mission: 'All-Weather Maritime SAR',
      orbital_shell_km: 562,
      inclination_deg: 53.0,
      drag_margin_days: 66,
      science_value_per_hour: 21,
      fuel_budget_kg: 17.9,
      orbit_phase_rad: 2.1,
      notes: 'High-value maritime pass contracts; unnecessary safe mode is costly.',
    },
    {
      id: 'MER-B03',
      name: 'Meridian Relay-3',
      bus_family: 'BUS-B',
      mission: 'Ka-Band Inter-Sat Relay',
      orbital_shell_km: 615,
      inclination_deg: 53.2,
      drag_margin_days: 92,
      science_value_per_hour: 20,
      fuel_budget_kg: 21.0,
      orbit_phase_rad: 3.65,
      notes: 'Bus-B avionics; stays stable up to Kp 7 when maneuvers are deferred.',
    },
    {
      id: 'MER-B04',
      name: 'Meridian Relay-4',
      bus_family: 'BUS-B',
      mission: 'Polar Data Backhaul',
      orbital_shell_km: 620,
      inclination_deg: 86.4,
      drag_margin_days: 88,
      science_value_per_hour: 19,
      fuel_budget_kg: 19.6,
      orbit_phase_rad: 5.2,
      notes: 'Polar Bus-B node; needs SAFE_MODE only at severe G4+ (Kp >= 8).',
    },
    {
      id: 'MER-C01',
      name: 'MeridianSkim-1',
      bus_family: 'BUS-C',
      mission: 'VLEO Sub-Meter Recon',
      orbital_shell_km: 410,
      inclination_deg: 45.0,
      drag_margin_days: 7,
      science_value_per_hour: 14,
      fuel_budget_kg: 9.8,
      orbit_phase_rad: 0.95,
      notes: 'Very-low 410 km shell; thermospheric density spikes threaten rapid decay.',
    },
    {
      id: 'MER-C02',
      name: 'MeridianSkim-2',
      bus_family: 'BUS-C',
      mission: 'VLEO Atmospheric Lidar',
      orbital_shell_km: 422,
      inclination_deg: 45.0,
      drag_margin_days: 9,
      science_value_per_hour: 13,
      fuel_budget_kg: 10.4,
      orbit_phase_rad: 2.5,
      notes: 'Low drag margin at 422 km; benefits from early RAISE_ALTITUDE at Kp >= 7.',
    },
    {
      id: 'MER-C03',
      name: 'MeridianSkim-3',
      bus_family: 'BUS-C',
      mission: 'VLEO RF Spectrum Monitor',
      orbital_shell_km: 432,
      inclination_deg: 45.2,
      drag_margin_days: 11,
      science_value_per_hour: 12,
      fuel_budget_kg: 10.9,
      orbit_phase_rad: 4.05,
      notes: 'VLEO drag-sensitive shell; requires altitude protection during severe storms.',
    },
    {
      id: 'MER-C04',
      name: 'Meridian Tech-4',
      bus_family: 'BUS-C',
      mission: 'High-Shell Bus-C Pathfinder',
      orbital_shell_km: 565,
      inclination_deg: 45.5,
      drag_margin_days: 70,
      science_value_per_hour: 11,
      fuel_budget_kg: 16.2,
      orbit_phase_rad: 5.55,
      notes: 'Same Bus-C avionics as Skim-1..3, but at 565 km where drag risk is minimal.',
    },
  ];
}

function computeOutcomeForSatellite(
  sat: SatelliteSpec,
  actualLevel: StormLevel,
  kpActual: number
): StormGroundTruthOutcome {
  const isVleo = sat.orbital_shell_km <= 435;

  let optimal: PostureAction = 'MONITOR';
  let acceptable: PostureAction[] = ['MONITOR'];
  let anomalyIfMonitor: string | null = null;
  let anomalySeverity: StormGroundTruthOutcome['anomaly_severity'] = 'NONE';
  let recoveryHours = 0;

  if (sat.bus_family === 'BUS-A') {
    if (kpActual >= 6 && kpActual < 7.5) {
      optimal = 'SAFE_MODE';
      acceptable = ['SAFE_MODE'];
      anomalyIfMonitor = 'Star-tracker single-event upsets caused attitude lock dropout (14h recovery)';
      anomalySeverity = 'MODERATE';
      recoveryHours = 14;
    } else if (kpActual >= 7.5) {
      optimal = 'SAFE_MODE';
      acceptable = ['SAFE_MODE'];
      anomalyIfMonitor =
        'Severe star-tracker saturation and reaction-wheel desaturation fault (24h recovery)';
      anomalySeverity = 'SEVERE';
      recoveryHours = 24;
    } else {
      optimal = 'MONITOR';
      acceptable = ['MONITOR', 'DEFER_MANEUVERS'];
    }
  } else if (sat.bus_family === 'BUS-B') {
    if (kpActual >= 8) {
      optimal = 'SAFE_MODE';
      acceptable = ['SAFE_MODE'];
      anomalyIfMonitor = 'G4/G5 charging spike tripped S-band PA & halted active burn (18h recovery)';
      anomalySeverity = 'SEVERE';
      recoveryHours = 18;
    } else if (kpActual >= 6.5) {
      optimal = 'DEFER_MANEUVERS';
      acceptable = ['DEFER_MANEUVERS', 'SAFE_MODE'];
      anomalyIfMonitor =
        'Scheduled station-keeping burn aborted mid-thrust under geomagnetic disturbance (6h recovery)';
      anomalySeverity = 'MINOR';
      recoveryHours = 6;
    } else {
      optimal = 'MONITOR';
      acceptable = ['MONITOR', 'DEFER_MANEUVERS'];
    }
  } else {
    // BUS-C
    if (isVleo && kpActual >= 7) {
      optimal = 'RAISE_ALTITUDE';
      acceptable = ['RAISE_ALTITUDE'];
      anomalyIfMonitor = `Thermospheric density surge at ${sat.orbital_shell_km} km caused 3.8 km orbital decay and drag-recovery outage (20h recovery)`;
      anomalySeverity = 'SEVERE';
      recoveryHours = 20;
    } else if (isVleo && kpActual >= 6) {
      optimal = 'DEFER_MANEUVERS';
      acceptable = ['DEFER_MANEUVERS', 'RAISE_ALTITUDE'];
      anomalyIfMonitor = `Elevated atmospheric drag perturbed attitude control at ${sat.orbital_shell_km} km (5h recovery)`;
      anomalySeverity = 'MINOR';
      recoveryHours = 5;
    } else if (!isVleo && kpActual >= 7.5) {
      optimal = 'DEFER_MANEUVERS';
      acceptable = ['DEFER_MANEUVERS', 'SAFE_MODE'];
      anomalyIfMonitor = 'Planned calibration slew drifted off-target during Kp >= 7.5 disturbance (4h recovery)';
      anomalySeverity = 'MINOR';
      recoveryHours = 4;
    } else {
      optimal = 'MONITOR';
      acceptable = ['MONITOR', 'DEFER_MANEUVERS'];
    }
  }

  const sv = sat.science_value_per_hour;

  const scienceLossByAction: Record<PostureAction, number> = {
    MONITOR: anomalyIfMonitor ? recoveryHours : 0,
    DEFER_MANEUVERS: optimal === 'RAISE_ALTITUDE' ? 14 : optimal === 'SAFE_MODE' ? Math.max(recoveryHours - 4, 6) : 1.5,
    SAFE_MODE: 10,
    RAISE_ALTITUDE: 4,
  };

  const fuelImpactByAction: Record<PostureAction, number> = {
    MONITOR: isVleo && kpActual >= 7 ? 1.8 : 0.05,
    DEFER_MANEUVERS: isVleo && kpActual >= 7 ? 1.2 : 0.05,
    SAFE_MODE: isVleo && kpActual >= 7 ? 1.6 : 0.1,
    RAISE_ALTITUDE: 0.65,
  };

  const computeCost = (action: PostureAction) => {
    const sciCost = scienceLossByAction[action] * sv;
    const fuelCost = fuelImpactByAction[action] * 40;
    const anomalyPenalty =
      action === optimal
        ? 0
        : acceptable.includes(action)
          ? 25
          : anomalySeverity === 'SEVERE'
            ? 240
            : anomalySeverity === 'MODERATE'
              ? 140
              : 45;
    return Math.round(sciCost + fuelCost + anomalyPenalty);
  };

  const costByAction: Record<PostureAction, number> = {
    MONITOR: computeCost('MONITOR'),
    DEFER_MANEUVERS: computeCost('DEFER_MANEUVERS'),
    SAFE_MODE: computeCost('SAFE_MODE'),
    RAISE_ALTITUDE: computeCost('RAISE_ALTITUDE'),
  };

  const outcomeSummary =
    optimal === 'MONITOR'
      ? `${sat.id} (${sat.bus_family}, ${sat.orbital_shell_km} km) remained nominal under ${actualLevel} (Kp ${kpActual}); safing was unnecessary.`
      : optimal === 'DEFER_MANEUVERS'
        ? `${sat.id} (${sat.bus_family}, ${sat.orbital_shell_km} km) needed DEFER_MANEUVERS under ${actualLevel} (Kp ${kpActual}) to preserve payload uptime without full safe mode.`
        : optimal === 'RAISE_ALTITUDE'
          ? `${sat.id} (${sat.bus_family}, ${sat.orbital_shell_km} km) required RAISE_ALTITUDE under ${actualLevel} (Kp ${kpActual}) to counter thermospheric drag.`
          : `${sat.id} (${sat.bus_family}, ${sat.orbital_shell_km} km) required SAFE_MODE under ${actualLevel} (Kp ${kpActual}) to avoid ${anomalyIfMonitor ?? 'subsystem upset'}.`;

  return {
    spacecraft_id: sat.id,
    optimal_action: optimal,
    acceptable_actions: acceptable,
    anomaly_if_monitor: anomalyIfMonitor,
    anomaly_severity: anomalySeverity,
    recovery_hours_if_unmitigated: recoveryHours,
    science_loss_hours_by_action: scienceLossByAction,
    fuel_impact_kg_by_action: fuelImpactByAction,
    cost_units_by_action: costByAction,
    outcome_summary: outcomeSummary,
  };
}

export function generateSyntheticScenario(): SyntheticScenario {
  const satellites = buildSatellites();

  const stormSpecs: Array<{
    id: string;
    sequence: number;
    name: string;
    forecast_level: StormLevel;
    actual_level: StormLevel;
    kp_forecast: number;
    kp_actual: number;
    time_to_impact_hours: number;
    forecast_source: StormEvent['forecast_source'];
    forecast_overcalled: boolean;
    solar_wind_kms: number;
    bz_nt: number;
    briefing: string;
  }> = [
    {
      id: 'STORM-1',
      sequence: 1,
      name: 'Storm 1 — Equinoctial G2 Shock',
      forecast_level: 'G2',
      actual_level: 'G2',
      kp_forecast: 6.0,
      kp_actual: 6.0,
      time_to_impact_hours: 4.5,
      forecast_source: 'SWPC-SYNOPTIC-A',
      forecast_overcalled: false,
      solar_wind_kms: 610,
      bz_nt: -11,
      briefing:
        'Moderate CME flank arrival. Generic G2 threshold treats all LEO buses identically.',
    },
    {
      id: 'STORM-2',
      sequence: 2,
      name: 'Storm 2 — Helios G3 Advisory (Over-Called)',
      forecast_level: 'G3',
      actual_level: 'G2',
      kp_forecast: 7.0,
      kp_actual: 5.0,
      time_to_impact_hours: 3.0,
      forecast_source: 'HELIOS-ENSEMBLE-B',
      forecast_overcalled: true,
      solar_wind_kms: 540,
      bz_nt: -7,
      briefing:
        'HELIOS-ENSEMBLE-B issued a G3 alert (Kp 7), though solar-wind Bz turned northward before shock arrival.',
    },
    {
      id: 'STORM-3',
      sequence: 3,
      name: 'Storm 3 — High-Speed Stream G3',
      forecast_level: 'G3',
      actual_level: 'G3',
      kp_forecast: 7.0,
      kp_actual: 7.0,
      time_to_impact_hours: 2.2,
      forecast_source: 'SWPC-SYNOPTIC-A',
      forecast_overcalled: false,
      solar_wind_kms: 740,
      bz_nt: -15,
      briefing:
        'Sustained G3 coronal-hole stream with strong southward Bz; thermospheric heating rises sharply below 435 km.',
    },
    {
      id: 'STORM-4',
      sequence: 4,
      name: 'Storm 4 — 03:14 UTC G4 Upgrade',
      forecast_level: 'G4',
      actual_level: 'G4',
      kp_forecast: 8.0,
      kp_actual: 8.0,
      time_to_impact_hours: 1.4,
      forecast_source: 'MAGNETO-RAPID-C',
      forecast_overcalled: false,
      solar_wind_kms: 920,
      bz_nt: -24,
      briefing:
        'Operator at 3 a.m.: rapid G4 upgrade ahead of fast halo CME impact. Only 84 minutes to posture the 12-satellite fleet.',
    },
    {
      id: 'STORM-5',
      sequence: 5,
      name: 'Storm 5 — G4/G5-Class Super-Alert',
      forecast_level: 'G4/G5-class',
      actual_level: 'G4',
      kp_forecast: 8.5,
      kp_actual: 7.5,
      time_to_impact_hours: 1.8,
      forecast_source: 'HELIOS-ENSEMBLE-B',
      forecast_overcalled: true,
      solar_wind_kms: 860,
      bz_nt: -19,
      briefing:
        'HELIOS-ENSEMBLE-B forecasts G4/G5-class Kp 8.5. Past history warns Helios can over-call by ~1 Kp unit, yet Kp 7.5 still exceeds Bus-A and VLEO Bus-C thresholds.',
    },
  ];

  const storms: StormEvent[] = stormSpecs.map((spec) => {
    const outcomes: Record<string, StormGroundTruthOutcome> = {};
    for (const sat of satellites) {
      outcomes[sat.id] = computeOutcomeForSatellite(sat, spec.actual_level, spec.kp_actual);
    }
    return {
      ...spec,
      outcomes,
    };
  });

  return {
    operator: 'Meridian Orbital',
    label: 'SYNTHETIC SCENARIO — MERIDIAN ORBITAL',
    generated_at: '2026-12-17T00:00:00.000Z',
    seed: 20261217,
    bus_profiles: {
      'BUS-A': {
        label: 'Bus Family A — Optical EO',
        characteristics: 'High-precision optical imaging payloads with dual star-trackers.',
        vulnerability_rule: 'Experiences star-tracker dropouts at Kp >= 6 if left in MONITOR.',
      },
      'BUS-B': {
        label: 'Bus Family B — SAR & Relay',
        characteristics: 'Rad-hardened radar/comms buses with high daily contract value.',
        vulnerability_rule:
          'Resilient up to Kp 7.5 when maneuvers are deferred (DEFER_MANEUVERS); needs SAFE_MODE at Kp >= 8.',
      },
      'BUS-C': {
        label: 'Bus Family C — VLEO & Pathfinder',
        characteristics: 'Low-altitude aerodynamic/tech buses spanning 410–565 km shells.',
        vulnerability_rule:
          'Shells <= 435 km require RAISE_ALTITUDE at Kp >= 7 due to thermospheric drag; 565 km shell does not.',
      },
    },
    satellites,
    storms,
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  const scenario = generateSyntheticScenario();
  const outPath = path.resolve(process.cwd(), 'data', 'scenario.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(scenario, null, 2) + '\n', 'utf8');
  console.log(`Generated deterministic scenario at ${outPath} (${scenario.satellites.length} satellites, ${scenario.storms.length} storms)`);
}
