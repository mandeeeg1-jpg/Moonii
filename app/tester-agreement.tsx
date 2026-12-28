import React from "react";
import LegalPage from "@/components/LegalPage";
import { TESTER_AGREEMENT } from "@/lib/legal";

export default function TesterAgreementScreen() {
  return <LegalPage title="Beta Tester Agreement" blocks={TESTER_AGREEMENT} testID="agreement-page" />;
}
