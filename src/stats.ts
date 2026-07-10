// Agrégation des stats d'une campagne (fonction pure). Ouvertures/clics = UNIQUES.

type SendLike = { status: string; openedAt: string | null; clickedAt: string | null };

export type CampaignStats = {
  total: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
  unsubscribed: number;
  openRate: number; // % sur les délivrés, 1 décimale
  clickRate: number;
};

const round1 = (x: number) => Math.round(x * 10) / 10;

export function computeStats(sends: SendLike[], unsubscribed: number): CampaignStats {
  const total = sends.length;
  const opened = sends.filter((s) => !!s.openedAt).length;
  const clicked = sends.filter((s) => !!s.clickedAt).length;
  const bounced = sends.filter((s) => s.status === "bounced").length;
  const complained = sends.filter((s) => s.status === "complained").length;
  const delivered = sends.filter((s) => s.status === "delivered" || !!s.openedAt || !!s.clickedAt).length;

  return {
    total,
    delivered,
    opened,
    clicked,
    bounced,
    complained,
    unsubscribed,
    openRate: delivered > 0 ? round1((opened / delivered) * 100) : 0,
    clickRate: delivered > 0 ? round1((clicked / delivered) * 100) : 0,
  };
}
