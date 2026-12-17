export interface BandBridgeConfig {
  apiKey: string;
  roomId: string;
  baseUrl: string;
}

export interface BandRelayResult {
  sent: boolean;
  reason?: string;
}

/**
 * Optional Band AI (https://www.band.ai) collaboration room relay.
 * Uses free Band account room messaging only when BAND_API_KEY and BAND_ROOM_ID are set.
 * Never activates paid services or silently fabricates delivery.
 */
export async function relayStormAlertToBand(
  config: BandBridgeConfig,
  summary: string
): Promise<BandRelayResult> {
  if (!config.apiKey || !config.roomId) {
    return {
      sent: false,
      reason: 'BAND_API_KEY or BAND_ROOM_ID not configured (optional integration).',
    };
  }

  try {
    const res = await fetch(
      `${config.baseUrl.replace(/\/$/, '')}/api/v1/agent/chats/${encodeURIComponent(config.roomId)}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({ content: summary }),
      }
    );

    if (!res.ok) {
      return {
        sent: false,
        reason: `Band API responded with HTTP ${res.status}`,
      };
    }

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Network error reaching Band API',
    };
  }
}
