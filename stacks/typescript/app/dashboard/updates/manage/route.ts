import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import {
  addUpdate,
  deleteFile,
  fileLimit,
  markRead,
  uploadFile,
} from "../../../../lib/updates/data";
import {
  deliverEmail,
  emailDeliveryEnabled,
} from "../../../../lib/updates/email";

const path = "/dashboard/updates";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  if (
    !hasFormBody(request, "application/x-www-form-urlencoded", 8192) &&
    !hasFormBody(request, "multipart/form-data", fileLimit + 4096)
  )
    return new Response(null, { status: 400 });

  const form = await request.formData().catch(() => null);
  if (!form) return new Response(null, { status: 400 });
  const owner = session.id;
  const intent = form.get("intent");

  switch (intent) {
    case "upload": {
      const file = form.get("file");
      if (!(file instanceof File) || !file.size || file.size > fileLimit) {
        return redirectTo(path + "?error=file");
      }
      if (!(await uploadFile(owner, file)))
        return redirectTo(path + "?error=limit");
      break;
    }
    case "delete": {
      const id = form.get("id");
      if (
        typeof id !== "string" ||
        id.length !== 36 ||
        !(await deleteFile(owner, id))
      ) {
        return new Response(null, { status: 404 });
      }
      break;
    }
    case "mark-read":
      await markRead(owner);
      break;
    case "preview":
    case "deliver": {
      const message = form.get("message");
      if (
        typeof message !== "string" ||
        !message.trim() ||
        message.length > 500
      ) {
        return redirectTo(path + "?error=message");
      }
      if (intent === "deliver") {
        if (session.role !== "operator" || !emailDeliveryEnabled()) {
          return new Response(null, { status: 403 });
        }
        const accepted = await deliverEmail(message.trim());
        await addUpdate(
          owner,
          "Email delivery",
          accepted ? "Accepted by SMTP" : "SMTP did not confirm acceptance",
        );
      } else {
        await addUpdate(owner, "Email preview", message.trim());
      }
      break;
    }
    default:
      return new Response(null, { status: 400 });
  }
  return redirectTo(path);
}
