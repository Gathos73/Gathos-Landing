import Link from "next/link";
import { dashboardPath } from "../dashboard/lib/paths";
import { CREATOR_COUPON, planReviewPath } from "../dashboard/lib/purchase";
import styles from "./creator-offer-banner.module.css";

export function CreatorOfferBanner({ inert }: { inert?: boolean }) {
  return (
    <aside aria-label="Black Friday offer" className={styles.banner} inert={inert}>
      <span aria-hidden="true">⚡</span>{" "}
      Create Images, Videos, Speech &amp; Transcriptions with the Creator Plan — <strong>Now 50% OFF!</strong>{" "}
      Use code <strong>{CREATOR_COUPON}</strong>.{" "}
      <Link href={dashboardPath(planReviewPath("creator", false, CREATOR_COUPON))}>Claim Offer</Link>
    </aside>
  );
}
