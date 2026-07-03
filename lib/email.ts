import nodemailer from 'nodemailer';

function getTransporter() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export interface PlanEmailData {
  managerName: string;
  teamName: string;
  companyName: string;
  gapDimension: string;
  rootCause: string;
  explanation: string;
  actions: { title: string; frequency: string; rationale: string }[];
  seguimientoUrl: string;
}

export async function sendPlanCreatedEmail(data: PlanEmailData): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) return false;

  const from = process.env.GMAIL_USER!;
  const actionsList = data.actions
    .map((a, i) => `${i + 1}. ${a.title} (${a.frequency})\n   ${a.rationale}`)
    .join('\n\n');

  const text = `Hola ${data.managerName},

Se creó un plan de acción para el equipo de ${data.teamName} en ${data.companyName}.

DIAGNÓSTICO
Brecha detectada: ${data.gapDimension}
Causa raíz probable: ${data.rootCause}

${data.explanation}

PLAN DE ACCIÓN (3-4 semanas iniciales)
${actionsList}

Puedes revisar y marcar el avance en:
${data.seguimientoUrl}

---
Mores — Copiloto Cultural`;

  const html = `
<div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#1e293b">
  <h2 style="color:#4f46e5">Plan de acción creado — ${data.teamName}</h2>
  <p>Hola <strong>${data.managerName}</strong>,</p>
  <p>Se creó un plan de acción para tu equipo en <strong>${data.companyName}</strong>.</p>

  <div style="background:#f8fafc;border-left:4px solid #4f46e5;padding:16px;margin:20px 0;border-radius:4px">
    <p style="margin:0 0 8px;font-size:13px;color:#64748b;text-transform:uppercase;font-weight:600">Diagnóstico</p>
    <p style="margin:0 0 4px"><strong>Brecha detectada:</strong> ${data.gapDimension}</p>
    <p style="margin:0 0 8px"><strong>Causa raíz probable:</strong> ${data.rootCause}</p>
    <p style="margin:0;font-style:italic;color:#475569">${data.explanation}</p>
  </div>

  <h3 style="color:#1e293b">Plan de acción</h3>
  ${data.actions.map((a, i) => `
    <div style="border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin-bottom:12px">
      <p style="margin:0 0 4px;font-weight:600">${i + 1}. ${a.title}</p>
      <p style="margin:0 0 4px;font-size:13px;color:#64748b">${a.frequency}</p>
      <p style="margin:0;font-size:14px;color:#475569">${a.rationale}</p>
    </div>
  `).join('')}

  <p style="margin-top:24px">
    <a href="${data.seguimientoUrl}" style="background:#4f46e5;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
      Ver plan y marcar avances
    </a>
  </p>
  <p style="margin-top:32px;font-size:12px;color:#94a3b8">Mores — Copiloto Cultural</p>
</div>`;

  try {
    await transporter.sendMail({
      from,
      to: from,
      subject: `Plan de acción — ${data.teamName} (${data.gapDimension})`,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error('Email error:', err);
    return false;
  }
}
