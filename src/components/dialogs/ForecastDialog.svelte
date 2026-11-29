<script lang="ts">
  import { t } from "../../i18n";
  import DialogFrame from "./DialogFrame.svelte";
</script>

<DialogFrame title={t("forecastDialog.howTheChanceIsCalculated")}>
  <p>
    {t("forecastDialog.automaticEstimate")}
  </p>
  <p>
    {t("forecastDialog.specificGodEstimate")}
  </p>
  <p>
    {t("forecastDialog.coreSlots")}
  </p>
  <p>
    {t("forecastDialog.sigilRules")}
  </p>
  <p>
    {t("forecastDialog.rarityRules")}
  </p>
  <p>
    {t("forecastDialog.swapRules")}
  </p>
</DialogFrame>
