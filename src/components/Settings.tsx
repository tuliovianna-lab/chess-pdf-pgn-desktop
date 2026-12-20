import { ArrowLeft, ExternalLink } from "lucide-react";
import { type ReactNode, useId } from "react";
import { FolderSelect } from "@/components/FolderSelect";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useText } from "@/i18n";
import { type Lang, type Settings as Values, type Theme, useModel } from "@/lib/model";

const APP = "https://github.com/tuliovianna-lab/chess-pdf-pgn-desktop";
const ENGINE = "https://github.com/tuliovianna-lab/chess-pdf-pgn";

export function Settings({ onBack }: { onBack: () => void }) {
  const t = useText();
  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-12 shrink-0 items-center px-3">
        <Button autoFocus variant="ghost" onClick={onBack}>
          <ArrowLeft />
          {t("settings.back")}
        </Button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
        <div className="mx-auto max-w-2xl space-y-6">
          <h1 className="text-2xl font-semibold tracking-tight">{t("settings.title")}</h1>
          <Appearance />
          <Files />
          <Speed />
          <About />
        </div>
      </main>
    </div>
  );
}

function Appearance() {
  const t = useText();
  const { settings, change } = useModel();
  const themes = { system: t("settings.themeSystem"), light: t("settings.themeLight"), dark: t("settings.themeDark") };
  return (
    <Group title={t("settings.look")}>
      <Row label={t("settings.lang")}>
        {(id) => (
          <Choice<Lang>
            id={id}
            value={settings.lang}
            options={{ en: "English", "pt-BR": "Português (Brasil)" }}
            onChange={(lang) => change({ lang })}
          />
        )}
      </Row>
      <Row label={t("settings.theme")}>
        {(id) => <Choice<Theme> id={id} value={settings.theme} options={themes} onChange={(theme) => change({ theme })} />}
      </Row>
    </Group>
  );
}

function Files() {
  const t = useText();
  const { settings, change, running } = useModel();
  return (
    <Group title={t("settings.files")}>
      <Row label={t("settings.folder")} hint={t("settings.folderHint")}>
        {(id) => <FolderSelect id={id} disabled={running} />}
      </Row>
      <Row label={t("settings.subfolders")} hint={t("settings.subfoldersHint")}>
        {(id) => <Switch id={id} checked={settings.subfolders} onCheckedChange={(subfolders) => change({ subfolders })} />}
      </Row>
      <Row label={t("settings.list")} hint={t("settings.listHint")}>
        {(id) => <Switch id={id} checked={settings.saveList} onCheckedChange={(saveList) => change({ saveList })} />}
      </Row>
    </Group>
  );
}

function Speed() {
  const t = useText();
  const { settings, change, running } = useModel();
  return (
    <Group title={t("settings.speed")}>
      <Row label={t("settings.device")} hint={t("settings.deviceHint")}>
        {(id) => (
          <Choice<Values["device"]>
            id={id}
            disabled={running}
            value={settings.device}
            options={{ best: t("settings.deviceBest"), processor: t("settings.deviceProcessor") }}
            onChange={(device) => change({ device })}
          />
        )}
      </Row>
    </Group>
  );
}

function About() {
  const t = useText();
  const { versions, openLink, openLicences } = useModel();
  const link = (text: string, action: () => void) => (
    <Button variant="ghost" size="sm" className="text-primary hover:text-primary" onClick={action}>
      {text}
      <ExternalLink />
    </Button>
  );
  return (
    <Group title={t("settings.about")}>
      <div className="space-y-2 p-4">
        <p className="font-medium">Chess PDF to PGN</p>
        <p className="text-sm tabular-nums">{t("settings.version", versions)}</p>
        <p className="max-w-prose text-sm text-pretty text-muted-foreground">{t("settings.aboutBody")}</p>
        <div className="-ml-2.5 flex flex-wrap gap-1 pt-1">
          {link(t("settings.site"), () => openLink(APP))}
          {link(t("settings.engine"), () => openLink(ENGINE))}
          {link(t("settings.licences"), openLicences)}
        </div>
      </div>
    </Group>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-medium">{title}</h2>
      <div className="divide-y rounded-xl border bg-card">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-6 px-4 py-3">
      <div className="min-w-0">
        <label htmlFor={id}>{label}</label>
        {hint && <p className="text-sm text-pretty text-muted-foreground">{hint}</p>}
      </div>
      <div className="flex min-w-0 shrink-0 justify-end">{children(id)}</div>
    </div>
  );
}

type ChoiceProps<T extends string> = {
  id: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
  disabled?: boolean;
};

function Choice<T extends string>({ id, value, options, onChange, disabled }: ChoiceProps<T>) {
  return (
    <Select value={value} onValueChange={(chosen) => onChange(chosen as T)} disabled={disabled}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="p-1">
        {Object.entries<string>(options).map(([key, text]) => (
          <SelectItem key={key} value={key}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
