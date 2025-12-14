import { storage } from "./storage";

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export async function getLogoUrl(): Promise<string | null> {
  const logoSetting = await storage.getSetting("app_logo");
  return logoSetting?.value || null;
}

export function getBaseUrl(): string {
  return process.env.REPLIT_DEV_DOMAIN 
    ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
    : process.env.BASE_URL || "https://portal.asddiagnostyka.pl";
}

export async function wrapInBaseTemplate(content: string, textContent: string): Promise<{ html: string; text: string }> {
  const logoUrl = await getLogoUrl();
  const baseUrl = getBaseUrl();
  const absoluteLogoUrl = logoUrl ? (logoUrl.startsWith("http") ? logoUrl : `${baseUrl}${logoUrl}`) : null;

  const html = `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <tr>
      <td style="padding: 24px; text-align: center; background-color: #0369a1;">
        ${absoluteLogoUrl 
          ? `<img src="${absoluteLogoUrl}" alt="ASD Diagnostyka" style="max-height: 60px; max-width: 200px;" />`
          : `<h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: bold;">ASD Diagnostyka</h1>`
        }
      </td>
    </tr>
    <tr>
      <td style="padding: 32px 24px;">
        ${content}
      </td>
    </tr>
    <tr>
      <td style="padding: 16px 24px; background-color: #f5f5f5; border-top: 1px solid #e5e5e5;">
        <p style="margin: 0; color: #6b7280; font-size: 12px; text-align: center;">
          Wiadomość wygenerowana automatycznie — prosimy nie odpowiadać na tę wiadomość.
        </p>
        <p style="margin: 8px 0 0 0; color: #6b7280; font-size: 12px; text-align: center;">
          © ${new Date().getFullYear()} ASD Diagnostyka. Wszelkie prawa zastrzeżone.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>
`;

  const text = `ASD Diagnostyka

${textContent}

---
Wiadomość wygenerowana automatycznie — prosimy nie odpowiadać na tę wiadomość.
© ${new Date().getFullYear()} ASD Diagnostyka. Wszelkie prawa zastrzeżone.
`;

  return { html, text };
}

// ==================== USER ACCOUNT EMAILS ====================

export async function welcomeParentEmail(
  name: string,
  email: string,
  tempPassword: string,
  loginUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Witaj ${name}!</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Twoje konto w portalu ASD Diagnostyka zostało utworzone. Poniżej znajdziesz dane do logowania:
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 0; color: #4b5563; font-size: 14px;"><strong>Tymczasowe hasło:</strong> ${tempPassword}</p>
    </div>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Po pierwszym zalogowaniu zalecamy zmianę hasła na własne.
    </p>
    <a href="${loginUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zaloguj się do portalu
    </a>
  `;

  const textContent = `Witaj ${name}!

Twoje konto w portalu ASD Diagnostyka zostało utworzone.

Email: ${email}
Tymczasowe hasło: ${tempPassword}

Po pierwszym zalogowaniu zalecamy zmianę hasła na własne.

Zaloguj się: ${loginUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: "Witaj w portalu ASD Diagnostyka",
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function welcomeSpecialistEmail(
  name: string,
  email: string,
  tempPassword: string,
  loginUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Witaj ${name}!</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Zostałeś dodany jako specjalista w portalu ASD Diagnostyka. Poniżej znajdziesz dane do logowania:
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;"><strong>Email:</strong> ${email}</p>
      <p style="margin: 0; color: #4b5563; font-size: 14px;"><strong>Tymczasowe hasło:</strong> ${tempPassword}</p>
    </div>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Po pierwszym zalogowaniu zalecamy zmianę hasła na własne oraz uzupełnienie profilu specjalisty.
    </p>
    <a href="${loginUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zaloguj się do portalu
    </a>
  `;

  const textContent = `Witaj ${name}!

Zostałeś dodany jako specjalista w portalu ASD Diagnostyka.

Email: ${email}
Tymczasowe hasło: ${tempPassword}

Po pierwszym zalogowaniu zalecamy zmianę hasła na własne oraz uzupełnienie profilu specjalisty.

Zaloguj się: ${loginUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: "Witaj w zespole ASD Diagnostyka",
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function passwordResetEmail(
  name: string,
  resetUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Resetowanie hasła</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${name},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Otrzymaliśmy prośbę o zresetowanie hasła do Twojego konta. Kliknij poniższy przycisk, aby ustawić nowe hasło:
    </p>
    <a href="${resetUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zresetuj hasło
    </a>
    <p style="margin: 16px 0 0 0; color: #6b7280; font-size: 12px; line-height: 1.6;">
      Jeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość. Link wygasa po 24 godzinach.
    </p>
  `;

  const textContent = `Resetowanie hasła

Witaj ${name},

Otrzymaliśmy prośbę o zresetowanie hasła do Twojego konta.

Zresetuj hasło: ${resetUrl}

Jeśli nie prosiłeś o reset hasła, zignoruj tę wiadomość. Link wygasa po 24 godzinach.`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: "Resetowanie hasła - ASD Diagnostyka",
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== COMMUNICATION EMAILS ====================

export async function newMessageFromSpecialistEmail(
  parentName: string,
  specialistName: string,
  childName: string,
  messagePreview: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowa wiadomość od specjalisty</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Specjalista <strong>${specialistName}</strong> wysłał Ci wiadomość dotyczącą dziecka <strong>${childName}</strong>.
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #0369a1;">
      <p style="margin: 0; color: #4b5563; font-size: 14px; font-style: italic;">"${messagePreview}..."</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz pełną wiadomość
    </a>
  `;

  const textContent = `Nowa wiadomość od specjalisty

Witaj ${parentName},

Specjalista ${specialistName} wysłał Ci wiadomość dotyczącą dziecka ${childName}.

"${messagePreview}..."

Zobacz pełną wiadomość: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowa wiadomość od ${specialistName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function newMessageFromParentEmail(
  recipientName: string,
  parentName: string,
  childName: string,
  messagePreview: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowa wiadomość od rodzica</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${recipientName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Rodzic <strong>${parentName}</strong> wysłał wiadomość dotyczącą dziecka <strong>${childName}</strong>.
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #0369a1;">
      <p style="margin: 0; color: #4b5563; font-size: 14px; font-style: italic;">"${messagePreview}..."</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz pełną wiadomość
    </a>
  `;

  const textContent = `Nowa wiadomość od rodzica

Witaj ${recipientName},

Rodzic ${parentName} wysłał wiadomość dotyczącą dziecka ${childName}.

"${messagePreview}..."

Zobacz pełną wiadomość: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowa wiadomość od ${parentName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function newMessageFromConciergeEmail(
  parentName: string,
  conciergeName: string,
  messagePreview: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowa wiadomość od koordynatora</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Koordynator <strong>${conciergeName}</strong> wysłał Ci wiadomość.
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px; border-left: 4px solid #0369a1;">
      <p style="margin: 0; color: #4b5563; font-size: 14px; font-style: italic;">"${messagePreview}..."</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz pełną wiadomość
    </a>
  `;

  const textContent = `Nowa wiadomość od koordynatora

Witaj ${parentName},

Koordynator ${conciergeName} wysłał Ci wiadomość.

"${messagePreview}..."

Zobacz pełną wiadomość: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowa wiadomość od ${conciergeName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== LAB TEST EMAILS ====================

export async function labTestAssignedEmail(
  parentName: string,
  childName: string,
  testName: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowe badanie laboratoryjne</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Nowe badanie laboratoryjne zostało zlecone dla dziecka <strong>${childName}</strong>:
    </p>
    <div style="background-color: #dbeafe; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #1e40af; font-size: 16px; font-weight: 500;">${testName}</p>
    </div>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Zaloguj się do portalu, aby zobaczyć szczegóły i opłacić badanie.
    </p>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz szczegóły badania
    </a>
  `;

  const textContent = `Nowe badanie laboratoryjne

Witaj ${parentName},

Nowe badanie laboratoryjne zostało zlecone dla dziecka ${childName}:

${testName}

Zaloguj się do portalu, aby zobaczyć szczegóły i opłacić badanie: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowe badanie dla ${childName}: ${testName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function labTestResultsReadyEmail(
  parentName: string,
  childName: string,
  testName: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Wyniki badania są gotowe!</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Wyniki badania <strong>${testName}</strong> dla dziecka <strong>${childName}</strong> są już dostępne w portalu.
    </p>
    <div style="background-color: #d1fae5; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">✓ Wyniki są gotowe do pobrania</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz wyniki
    </a>
  `;

  const textContent = `Wyniki badania są gotowe!

Witaj ${parentName},

Wyniki badania ${testName} dla dziecka ${childName} są już dostępne w portalu.

Zobacz wyniki: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Wyniki badania ${testName} są gotowe`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function labTestPaymentReminderEmail(
  parentName: string,
  childName: string,
  testName: string,
  amount: string,
  paymentUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Przypomnienie o płatności</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Przypominamy o oczekującej płatności za badanie laboratoryjne dla dziecka <strong>${childName}</strong>:
    </p>
    <div style="background-color: #fef3c7; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #92400e; font-size: 14px;"><strong>Badanie:</strong> ${testName}</p>
      <p style="margin: 0; color: #92400e; font-size: 16px; font-weight: 500;"><strong>Kwota:</strong> ${amount} PLN</p>
    </div>
    <a href="${paymentUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Opłać badanie
    </a>
  `;

  const textContent = `Przypomnienie o płatności

Witaj ${parentName},

Przypominamy o oczekującej płatności za badanie laboratoryjne dla dziecka ${childName}:

Badanie: ${testName}
Kwota: ${amount} PLN

Opłać badanie: ${paymentUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Przypomnienie: płatność za badanie ${testName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== CLINICAL EMAILS ====================

export async function specialistNotesAddedEmail(
  parentName: string,
  childName: string,
  specialistName: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowe notatki specjalisty</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Specjalista <strong>${specialistName}</strong> dodał nowe notatki dotyczące dziecka <strong>${childName}</strong>.
    </p>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz notatki
    </a>
  `;

  const textContent = `Nowe notatki specjalisty

Witaj ${parentName},

Specjalista ${specialistName} dodał nowe notatki dotyczące dziecka ${childName}.

Zobacz notatki: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowe notatki od ${specialistName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function treatmentStageUpdatedEmail(
  parentName: string,
  childName: string,
  newStage: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const stageLabels: Record<string, string> = {
    'Initial': 'Początkowy',
    'Assessment': 'Ocena',
    'Treatment': 'Leczenie',
    'Follow-up': 'Kontrola',
  };
  const stageLabel = stageLabels[newStage] || newStage;

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Zmiana etapu leczenia</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Etap leczenia dziecka <strong>${childName}</strong> został zaktualizowany.
    </p>
    <div style="background-color: #dbeafe; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #1e40af; font-size: 16px; font-weight: 500;">Nowy etap: ${stageLabel}</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz szczegóły
    </a>
  `;

  const textContent = `Zmiana etapu leczenia

Witaj ${parentName},

Etap leczenia dziecka ${childName} został zaktualizowany.

Nowy etap: ${stageLabel}

Zobacz szczegóły: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Aktualizacja etapu leczenia: ${childName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function specialistAssignedEmail(
  parentName: string,
  childName: string,
  specialistName: string,
  specialty: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowy specjalista przypisany</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Do opieki nad dzieckiem <strong>${childName}</strong> został przypisany nowy specjalista:
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #1f2937; font-size: 16px; font-weight: 500;">${specialistName}</p>
      <p style="margin: 0; color: #4b5563; font-size: 14px;">${specialty}</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz profil specjalisty
    </a>
  `;

  const textContent = `Nowy specjalista przypisany

Witaj ${parentName},

Do opieki nad dzieckiem ${childName} został przypisany nowy specjalista:

${specialistName}
${specialty}

Zobacz profil specjalisty: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowy specjalista: ${specialistName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== CONSULTATION EMAILS ====================

export async function consultationScheduledEmail(
  parentName: string,
  childName: string,
  specialistName: string,
  date: string,
  time: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Konsultacja zaplanowana</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Konsultacja dla dziecka <strong>${childName}</strong> została zaplanowana:
    </p>
    <div style="background-color: #dbeafe; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #1e40af; font-size: 14px;"><strong>Specjalista:</strong> ${specialistName}</p>
      <p style="margin: 0 0 8px 0; color: #1e40af; font-size: 14px;"><strong>Data:</strong> ${date}</p>
      <p style="margin: 0; color: #1e40af; font-size: 14px;"><strong>Godzina:</strong> ${time}</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz szczegóły
    </a>
  `;

  const textContent = `Konsultacja zaplanowana

Witaj ${parentName},

Konsultacja dla dziecka ${childName} została zaplanowana:

Specjalista: ${specialistName}
Data: ${date}
Godzina: ${time}

Zobacz szczegóły: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Konsultacja zaplanowana: ${date} o ${time}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function consultationReminderEmail(
  parentName: string,
  childName: string,
  specialistName: string,
  date: string,
  time: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Przypomnienie o konsultacji</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Przypominamy o zbliżającej się konsultacji dla dziecka <strong>${childName}</strong>:
    </p>
    <div style="background-color: #fef3c7; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #92400e; font-size: 14px;"><strong>Specjalista:</strong> ${specialistName}</p>
      <p style="margin: 0 0 8px 0; color: #92400e; font-size: 14px;"><strong>Data:</strong> ${date}</p>
      <p style="margin: 0; color: #92400e; font-size: 14px;"><strong>Godzina:</strong> ${time}</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz szczegóły
    </a>
  `;

  const textContent = `Przypomnienie o konsultacji

Witaj ${parentName},

Przypominamy o zbliżającej się konsultacji dla dziecka ${childName}:

Specjalista: ${specialistName}
Data: ${date}
Godzina: ${time}

Zobacz szczegóły: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Przypomnienie: konsultacja ${date} o ${time}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function consultationCancelledEmail(
  parentName: string,
  childName: string,
  specialistName: string,
  date: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Konsultacja anulowana</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Konsultacja dla dziecka <strong>${childName}</strong> ze specjalistą <strong>${specialistName}</strong> zaplanowana na <strong>${date}</strong> została anulowana.
    </p>
    <div style="background-color: #fee2e2; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #991b1b; font-size: 14px;">Skontaktuj się z nami, aby umówić nowy termin.</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Przejdź do portalu
    </a>
  `;

  const textContent = `Konsultacja anulowana

Witaj ${parentName},

Konsultacja dla dziecka ${childName} ze specjalistą ${specialistName} zaplanowana na ${date} została anulowana.

Skontaktuj się z nami, aby umówić nowy termin.

Przejdź do portalu: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Konsultacja anulowana: ${date}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== DOCUMENT EMAILS ====================

export async function documentUploadedEmail(
  recipientName: string,
  uploaderName: string,
  childName: string,
  documentName: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowy dokument przesłany</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${recipientName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Użytkownik <strong>${uploaderName}</strong> przesłał nowy dokument dotyczący dziecka <strong>${childName}</strong>:
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #1f2937; font-size: 14px;">📄 ${documentName}</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz dokument
    </a>
  `;

  const textContent = `Nowy dokument przesłany

Witaj ${recipientName},

Użytkownik ${uploaderName} przesłał nowy dokument dotyczący dziecka ${childName}:

📄 ${documentName}

Zobacz dokument: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Nowy dokument: ${documentName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function documentReviewedEmail(
  parentName: string,
  childName: string,
  documentName: string,
  reviewerName: string,
  portalUrl: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Dokument został przejrzany</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${parentName},
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Dokument <strong>${documentName}</strong> dla dziecka <strong>${childName}</strong> został przejrzany przez <strong>${reviewerName}</strong>.
    </p>
    <div style="background-color: #d1fae5; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0; color: #065f46; font-size: 14px;">✓ Dokument przejrzany</p>
    </div>
    <a href="${portalUrl}" style="display: inline-block; background-color: #0369a1; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 500;">
      Zobacz szczegóły
    </a>
  `;

  const textContent = `Dokument został przejrzany

Witaj ${parentName},

Dokument ${documentName} dla dziecka ${childName} został przejrzany przez ${reviewerName}.

Zobacz szczegóły: ${portalUrl}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `Dokument przejrzany: ${documentName}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

// ==================== ADMIN/SUPPORT EMAILS ====================

export async function supportRequestConfirmationEmail(
  senderEmail: string,
  subject: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Dziękujemy za kontakt!</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj,
    </p>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Otrzymaliśmy Twoją wiadomość i odpowiemy najszybciej jak to możliwe.
    </p>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;"><strong>Email:</strong> ${senderEmail}</p>
      <p style="margin: 0; color: #4b5563; font-size: 14px;"><strong>Temat:</strong> ${subject || "Brak tematu"}</p>
    </div>
    <p style="margin: 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Postaramy się odpowiedzieć w ciągu 24-48 godzin roboczych.
    </p>
  `;

  const textContent = `Dziękujemy za kontakt!

Witaj,

Otrzymaliśmy Twoją wiadomość i odpowiemy najszybciej jak to możliwe.

Email: ${senderEmail}
Temat: ${subject || "Brak tematu"}

Postaramy się odpowiedzieć w ciągu 24-48 godzin roboczych.`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: "Potwierdzenie otrzymania wiadomości - ASD Diagnostyka",
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function supportRequestAdminEmail(
  adminEmail: string,
  senderEmail: string,
  subject: string,
  message: string
): Promise<EmailTemplate> {
  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Nowa wiadomość z formularza kontaktowego</h2>
    <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;"><strong>Od:</strong> ${senderEmail}</p>
      <p style="margin: 0 0 8px 0; color: #4b5563; font-size: 14px;"><strong>Do:</strong> ${adminEmail}</p>
      <p style="margin: 0; color: #4b5563; font-size: 14px;"><strong>Temat:</strong> ${subject || "Brak tematu"}</p>
    </div>
    <h3 style="margin: 16px 0 8px 0; color: #1f2937; font-size: 16px;">Treść wiadomości:</h3>
    <div style="background-color: #ffffff; border: 1px solid #e5e5e5; padding: 16px; border-radius: 8px;">
      <p style="margin: 0; color: #4b5563; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${message}</p>
    </div>
  `;

  const textContent = `Nowa wiadomość z formularza kontaktowego

Od: ${senderEmail}
Do: ${adminEmail}
Temat: ${subject || "Brak tematu"}

Treść wiadomości:
${message}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `[Formularz kontaktowy] ${subject || "Nowa wiadomość"}`,
    html: wrapped.html,
    text: wrapped.text,
  };
}

export async function adminAlertEmail(
  adminName: string,
  alertType: string,
  alertMessage: string
): Promise<EmailTemplate> {
  const alertColors: Record<string, { bg: string; text: string; border: string }> = {
    error: { bg: "#fee2e2", text: "#991b1b", border: "#ef4444" },
    warning: { bg: "#fef3c7", text: "#92400e", border: "#f59e0b" },
    info: { bg: "#dbeafe", text: "#1e40af", border: "#3b82f6" },
    success: { bg: "#d1fae5", text: "#065f46", border: "#10b981" },
  };
  const colors = alertColors[alertType] || alertColors.info;

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #1f2937; font-size: 20px;">Alert systemowy</h2>
    <p style="margin: 0 0 16px 0; color: #4b5563; font-size: 14px; line-height: 1.6;">
      Witaj ${adminName},
    </p>
    <div style="background-color: ${colors.bg}; padding: 16px; border-radius: 8px; border-left: 4px solid ${colors.border}; margin-bottom: 16px;">
      <p style="margin: 0 0 8px 0; color: ${colors.text}; font-size: 12px; font-weight: 500; text-transform: uppercase;">${alertType.toUpperCase()}</p>
      <p style="margin: 0; color: ${colors.text}; font-size: 14px; line-height: 1.6;">${alertMessage}</p>
    </div>
    <p style="margin: 0; color: #6b7280; font-size: 12px;">
      Wygenerowano: ${new Date().toLocaleString('pl-PL')}
    </p>
  `;

  const textContent = `Alert systemowy

Witaj ${adminName},

[${alertType.toUpperCase()}]
${alertMessage}

Wygenerowano: ${new Date().toLocaleString('pl-PL')}`;

  const wrapped = await wrapInBaseTemplate(content, textContent);
  return {
    subject: `[${alertType.toUpperCase()}] Alert systemowy - ASD Diagnostyka`,
    html: wrapped.html,
    text: wrapped.text,
  };
}
