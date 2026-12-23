import PDFDocument from 'pdfkit';
import { prisma } from '../config/db';
import { getConsistencyAnalytics } from './sports-science.service';

export const generateResumePDF = async (userId: string): Promise<Buffer> => {
  // 1. Fetch all resume data
  const athlete = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      sports: {
        include: {
          _count: { select: { workoutLogs: true, achievements: true } },
        },
      },
      achievements: {
        orderBy: { eventDate: 'desc' },
        include: { sport: { select: { name: true } } },
      },
    },
  });

  if (!athlete) throw new Error('Athlete not found');

  const pbs = await prisma.workoutLog.findMany({
    where: { userId, isPersonalBest: true },
    orderBy: { performedAt: 'desc' },
    include: {
      workoutType: { select: { name: true, primaryMetricName: true, primaryMetricUnit: true } },
      sport: { select: { name: true } },
    },
  });

  const totalSessions = await prisma.workoutLog.count({ where: { userId } });

  const activeSport = athlete.sports.find((s) => s.isActive) || athlete.sports[0];
  let consistency = null;
  if (activeSport) {
    consistency = await getConsistencyAnalytics(userId, activeSport.id);
  }

  // 2. Build PDF
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - 100;

      // ---- HEADER ----
      doc.fontSize(28).font('Helvetica-Bold').fillColor('#1a1a2e').text('SPORTSHUB', { align: 'center' });
      doc.fontSize(10).font('Helvetica').fillColor('#666666').text('Digital Sports Resume', { align: 'center' });
      doc.moveDown(0.5);

      // Divider line
      doc.moveTo(50, doc.y).lineTo(50 + pageWidth, doc.y).strokeColor('#e0e0e0').lineWidth(1).stroke();
      doc.moveDown(1);

      // ---- ATHLETE INFO ----
      doc.fontSize(20).font('Helvetica-Bold').fillColor('#16213e').text(athlete.name);
      doc.fontSize(11).font('Helvetica').fillColor('#444444');

      const infoLines: string[] = [];
      if (athlete.email) infoLines.push(`Email: ${athlete.email}`);
      if (athlete.dateOfBirth) infoLines.push(`DOB: ${new Date(athlete.dateOfBirth).toLocaleDateString('en-IN')}`);
      if (athlete.gender) infoLines.push(`Gender: ${athlete.gender}`);
      if (athlete.heightCm) infoLines.push(`Height: ${athlete.heightCm} cm`);
      if (athlete.weightKg) infoLines.push(`Weight: ${athlete.weightKg} kg`);
      infoLines.push(`Member Since: ${athlete.createdAt.toLocaleDateString('en-IN')}`);

      infoLines.forEach((line) => doc.text(line));
      if (athlete.bio) {
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#666666').text(`Bio: ${athlete.bio}`, { width: pageWidth });
      }
      doc.moveDown(1);

      // ---- SPORTS OVERVIEW ----
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#0f3460').text('Sports');
      doc.moveTo(50, doc.y + 2).lineTo(50 + pageWidth, doc.y + 2).strokeColor('#0f3460').lineWidth(0.5).stroke();
      doc.moveDown(0.5);

      doc.fontSize(10).font('Helvetica').fillColor('#333333');
      athlete.sports.forEach((sport) => {
        doc.text(`• ${sport.name} (${sport.category || 'General'}) — ${sport._count.workoutLogs} sessions, ${sport._count.achievements} achievements`);
      });
      doc.moveDown(1);

      // ---- PERSONAL BESTS ----
      if (pbs.length > 0) {
        doc.fontSize(14).font('Helvetica-Bold').fillColor('#0f3460').text('Personal Bests');
        doc.moveTo(50, doc.y + 2).lineTo(50 + pageWidth, doc.y + 2).strokeColor('#0f3460').lineWidth(0.5).stroke();
        doc.moveDown(0.5);

        doc.fontSize(10).font('Helvetica').fillColor('#333333');
        pbs.forEach((pb) => {
          doc.text(`🏆 ${pb.sport.name} — ${pb.workoutType.name}: ${pb.primaryValue} ${pb.workoutType.primaryMetricUnit} (${pb.workoutType.primaryMetricName}) | ${pb.performedAt.toLocaleDateString('en-IN')}`);
        });
        doc.moveDown(1);
      }

      // ---- ACHIEVEMENTS ----
      if (athlete.achievements.length > 0) {
        // Check if we need a new page
        if (doc.y > 600) doc.addPage();

        doc.fontSize(14).font('Helvetica-Bold').fillColor('#0f3460').text('Achievements & Competitions');
        doc.moveTo(50, doc.y + 2).lineTo(50 + pageWidth, doc.y + 2).strokeColor('#0f3460').lineWidth(0.5).stroke();
        doc.moveDown(0.5);

        doc.fontSize(10).font('Helvetica').fillColor('#333333');
        athlete.achievements.forEach((a) => {
          const pos = a.positionOrMedal ? ` | ${a.positionOrMedal}` : '';
          doc.text(`🥇 ${a.title} — ${a.competitionName} (${a.level})${pos} | ${a.eventDate.toLocaleDateString('en-IN')}`);
        });
        doc.moveDown(1);
      }

      // ---- CONSISTENCY STATS ----
      if (consistency) {
        if (doc.y > 650) doc.addPage();

        doc.fontSize(14).font('Helvetica-Bold').fillColor('#0f3460').text('Training Consistency');
        doc.moveTo(50, doc.y + 2).lineTo(50 + pageWidth, doc.y + 2).strokeColor('#0f3460').lineWidth(0.5).stroke();
        doc.moveDown(0.5);

        doc.fontSize(10).font('Helvetica').fillColor('#333333');
        doc.text(`Weekly Frequency: ${consistency.weeklyFrequency} days/week`);
        doc.text(`Current Streak: ${consistency.currentStreak} days`);
        doc.text(`Longest Streak: ${consistency.longestStreak} days`);
        doc.text(`Active Days (Last 28): ${consistency.activeDaysLast28}/28`);
        doc.moveDown(1);
      }

      // ---- CAREER SUMMARY ----
      if (doc.y > 700) doc.addPage();

      doc.fontSize(14).font('Helvetica-Bold').fillColor('#0f3460').text('Career Summary');
      doc.moveTo(50, doc.y + 2).lineTo(50 + pageWidth, doc.y + 2).strokeColor('#0f3460').lineWidth(0.5).stroke();
      doc.moveDown(0.5);

      doc.fontSize(10).font('Helvetica').fillColor('#333333');
      doc.text(`Total Training Sessions: ${totalSessions}`);
      doc.text(`Total Personal Bests: ${pbs.length}`);
      doc.text(`Total Achievements: ${athlete.achievements.length}`);
      doc.text(`Sports Registered: ${athlete.sports.length}`);
      doc.moveDown(2);

      // ---- FOOTER ----
      doc.moveTo(50, doc.y).lineTo(50 + pageWidth, doc.y).strokeColor('#e0e0e0').lineWidth(1).stroke();
      doc.moveDown(0.5);
      doc.fontSize(8).font('Helvetica').fillColor('#999999').text(
        `Generated by SportsHub on ${new Date().toLocaleDateString('en-IN')} | This is a verified digital sports resume.`,
        { align: 'center' }
      );

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};