import { env } from "node:process";
import nodemailer from "nodemailer";
import { z } from "zod";

const cloudflareSettings = z.object({
  EVOPANEL_CF_ACCOUNT_ID: z.string().regex(/^[a-f0-9]{32}$/),
  EVOPANEL_CF_EMAIL_TOKEN: z.string().min(20),
  EVOPANEL_EMAIL_FROM: z.email(),
  EVOPANEL_EMAIL_FORWARD_FROM: z.email(),
  EVOPANEL_EMAIL_FORWARD_TO: z.email(),
});

const delivery = z.object({
  success: z.literal(true),
  result: z.object({
    delivered: z.array(z.string()).default([]),
    queued: z.array(z.string()).default([]),
  }),
});

export const createLoginEmail = (isPublic: boolean) => {
  if (!isPublic) {
    const mail = nodemailer.createTransport({
      host: "mailpit",
      port: 1025,
      secure: false,
      connectionTimeout: 5000,
      socketTimeout: 8000,
    });
    return async (email: string, subject: string, text: string) => {
      await mail.sendMail({
        from: "evopanel <login@evopanel.test>",
        to: email,
        subject,
        text,
      });
    };
  }
  if (env.EVOPANEL_EMAIL_SENDING !== "true") return null;
  const config = cloudflareSettings.parse(env);
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${config.EVOPANEL_CF_ACCOUNT_ID}/email/sending/send`;
  return async (email: string, subject: string, text: string) => {
    const to =
      email.toLowerCase() === config.EVOPANEL_EMAIL_FORWARD_FROM.toLowerCase()
        ? config.EVOPANEL_EMAIL_FORWARD_TO
        : email;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.EVOPANEL_CF_EMAIL_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to,
        from: config.EVOPANEL_EMAIL_FROM,
        subject,
        text,
      }),
      signal: AbortSignal.timeout(8000),
      redirect: "error",
    });
    if (!response.ok) throw new Error("Login email rejected");
    const parsed = delivery.safeParse(await response.json());
    if (
      !parsed.success ||
      ![...parsed.data.result.delivered, ...parsed.data.result.queued].some(
        (address) => address.toLowerCase() === to.toLowerCase(),
      )
    )
      throw new Error("Login email was not accepted");
  };
};
