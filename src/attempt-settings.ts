import { settingOptions } from "./catalog/setting-options";
import type { Setting } from "./domain";

interface Field {
  key: Setting;
  label: string;
  options: readonly string[];
  help: string;
  control?: "radio" | "slider";
}

interface SettingsGroup {
  heading: string;
  place: string;
  instructions?: string;
  fields: Field[];
}

export const settings: SettingsGroup[] = [
  {
    heading: "Mirror of Night",
    place: "No quarto de Zagreus",
    instructions:
      "Selecione aqui o talento que aparece em cada linha do Espelho. Para trocar de lado no jogo, use o botão à esquerda da linha após desbloquear os talentos alternativos com Nyx.",
    fields: [
      {
        key: "presence",
        label: "1ª linha do Espelho",
        options: settingOptions.presence,
        control: "radio",
        help: "Shadow Presence aumenta o dano pelas costas. Fiery Presence aumenta o dano contra inimigos que ainda estão com a vida cheia.",
      },
      {
        key: "cast",
        label: "6ª linha do Espelho · Cast",
        options: settingOptions.cast,
        control: "radio",
        help: "Infernal Soul aumenta a quantidade de Bloodstones. Com Stygian Soul, a munição do Cast se regenera com o tempo.",
      },
    ],
  },
  {
    heading: "Courtyard",
    place: "No pátio de treino, onde fica Skelly",
    fields: [
      {
        key: "weapon",
        label: "Arma equipada",
        options: settingOptions.weapon,
        control: "radio",
        help: "Selecione a arma para ver as melhorias do Daedalus Hammer disponíveis para ela.",
      },
      {
        key: "aspect",
        label: "Weapon Aspect",
        options: settingOptions.aspect,
        control: "radio",
        help: "Interaja de novo com a arma equipada para ver seus aspectos. Beowulf é do escudo e Hera é do arco.",
      },
      {
        key: "keepsake",
        label: "Keepsake",
        options: settingOptions.keepsake,
        help: "Sigil of the Dead ocupa o espaço de Chamado com Hades’ Aid. Para uma lembrança fora da lista, selecione Outra ou nenhuma.",
      },
    ],
  },
  {
    heading: "Probabilidades",
    place: "Espelho da Noite e Pacto de Punição",
    fields: [
      {
        key: "godsLegacy",
        label: "Gods’ Legacy",
        options: settingOptions.godsLegacy,
        control: "slider",
        help: "Cada nível soma 1 ponto percentual à rolagem de Lendárias e Duplas elegíveis.",
      },
      {
        key: "darkForesight",
        label: "Dark Foresight",
        options: settingOptions.darkForesight,
        control: "slider",
        help: "Cada nível soma 2 pontos percentuais ao alvo de recompensas de louro dourado.",
      },
      {
        key: "approvalProcess",
        label: "Approval Process",
        options: settingOptions.approvalProcess,
        control: "slider",
        help: "Cada nível bloqueia uma das três opções sorteadas.",
      },
    ],
  },
];
