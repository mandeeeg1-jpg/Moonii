import React from "react";
import LegalPage from "@/components/LegalPage";
import { PRIVACY_POLICY } from "@/lib/legal";

export default function PrivacyScreen() {
  return <LegalPage title="Privacy Policy" blocks={PRIVACY_POLICY} testID="privacy-page" />;
}
