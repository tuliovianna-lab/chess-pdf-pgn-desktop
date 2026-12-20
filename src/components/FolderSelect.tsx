import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useText } from "@/i18n";
import { useModel } from "@/lib/model";

/** Where the PGN goes. Choosing "another folder" opens the dialog of Windows. */
export function FolderSelect({ id, disabled }: { id: string; disabled?: boolean }) {
  const t = useText();
  const { settings, change, chooseFolder } = useModel();
  const choose = (value: string) => {
    if (value === "other") chooseFolder();
    else if (value === "beside") change({ folder: null });
  };
  return (
    <Select value={settings.folder === null ? "beside" : "folder"} onValueChange={choose} disabled={disabled}>
      <SelectTrigger id={id} className="max-w-72 min-w-0 bg-card" title={settings.folder ?? undefined}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="p-1">
        <SelectItem value="beside">{t("footer.beside")}</SelectItem>
        {settings.folder !== null && <SelectItem value="folder">{settings.folder}</SelectItem>}
        <SelectItem value="other">{t("footer.other")}</SelectItem>
      </SelectContent>
    </Select>
  );
}
