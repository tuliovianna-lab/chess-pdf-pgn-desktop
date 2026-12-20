import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useText } from "@/i18n";
import { useModel } from "@/lib/model";

export function CloseDialog() {
  const t = useText();
  const { closing, answerClose } = useModel();
  return (
    <Dialog open={closing} onOpenChange={(open) => !open && answerClose(false)}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("closing.title")}</DialogTitle>
          <DialogDescription>{t("closing.body")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => answerClose(true)}>
            {t("closing.leave")}
          </Button>
          <Button autoFocus onClick={() => answerClose(false)}>{t("closing.stay")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
