import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * GDPR Datenexport-Endpunkt
 * 
 * Dieser Endpunkt sammelt alle persönlichen Daten des Benutzers aus der Datenbank
 * und stellt sie als JSON-Download bereit (DSGVO-konform).
 * 
 * Dynamischer Ansatz: Nutzt verfügbare Prisma-Modelle ohne statische Definition.
 */
export async function GET(request: NextRequest) {
  try {
    // Benutzer-Session überprüfen
    const session = await verifySession(request);
    
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: 'Nicht autorisiert' },
        { status: 401 }
      );
    }

    const userId = session.userId;

    // Hilfsfunktion für sichere Datenbankabfragen
    // Nutzen Sie diese für neue Tabellen, die möglicherweise noch nicht im TypeScript-Schema sind
    const safeQuery = async (queryFn: () => Promise<any>, fallback: any = null) => {
      try {
        return await queryFn();
      } catch (error) {
        console.error('Query error:', error);
        return fallback;
      }
    };

    // Alle Benutzerdaten sammeln
    // HINWEIS: Um neue Tabellen hinzuzufügen:
    // 1. Fügen Sie die Variable zur destructuring-Liste hinzu
    // 2. Fügen Sie die Abfrage zu Promise.all hinzu (verwenden Sie safeQuery für neue Modelle)
    // 3. Fügen Sie die Daten zum exportData-Objekt hinzu
    const [
      user,
      addresses,
      sessions,
      twoFactor,
      transactions,
      invoices,
      invoiceQueue,
      tickets,
      ticketComments,
      files,
      services,
      servicePermissions,
      orders,
      deletionRequests,
      notifications,
      affiliateCodes,
      affiliateRequests,
      affiliateEarnings,
      affiliatePayouts,
      affiliateCodeUsages,
      ipv4Assignments,
      ipv4Reservations,
      sdnNetworks,
      vxlanConfigs,
      verificationDocuments,
      businessDetails,
      priceAdjustmentLogs,
      accountUpgradeRequest,
      activityLogs,
      dismissedAlerts
    ] = await Promise.all([
      // Benutzerprofil
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          role: true,
          balance: true,
          affiliateBalance: true,
          isActive: true,
          isEmailVerified: true,
          createdAt: true,
          updatedAt: true,
          lastLogin: true,
          lastPasswordChange: true,
          proxmoxUsername: true,
          accountType: true,
          verificationStatus: true,
          verificationLimit: true,
          // passwordHash wird absichtlich NICHT exportiert
        }
      }),

      // Adressen
      prisma.address.findMany({
        where: { userId }
      }),

      // Sessions (ohne Tokens)
      prisma.session.findMany({
        where: { userId },
        select: {
          id: true,
          createdAt: true,
          expiresAt: true,
          ipAddress: true,
          userAgent: true
        }
      }),

      // Zwei-Faktor-Authentifizierung (ohne Secrets)
      prisma.twoFactor.findUnique({
        where: { userId },
        select: {
          id: true,
          isEnabled: true,
          createdAt: true,
          updatedAt: true
        }
      }),

      // Transaktionen
      prisma.transaction.findMany({
        where: { userId }
      }),

      // Rechnungen
      prisma.invoice.findMany({
        where: { userId }
      }),

      // Rechnungswarteschlange
      prisma.invoiceQueue.findMany({
        where: { userId }
      }),

      // Support-Tickets
      prisma.ticket.findMany({
        where: { userId }
      }),

      // Ticket-Kommentare
      prisma.ticketComment.findMany({
        where: { userId }
      }),

      // Hochgeladene Dateien
      prisma.file.findMany({
        where: { uploadedBy: userId },
        select: {
          id: true,
          filename: true,
          filesize: true,
          mimetype: true,
          createdAt: true
          // filepath und storedName werden aus Sicherheitsgründen nicht exportiert
        }
      }),

      // Dienste
      prisma.service.findMany({
        where: { userId }
      }),

      // Service-Berechtigungen
      prisma.servicePermission.findMany({
        where: {
          OR: [
            { userId },
            { grantedBy: userId }
          ]
        }
      }),

      // Bestellungen
      prisma.order.findMany({
        where: { userId }
      }),

      // Löschanfragen
      prisma.deletionRequest.findMany({
        where: { userId }
      }),

      // Benachrichtigungen
      prisma.notification.findMany({
        where: { userId }
      }),

      // Affiliate-Codes
      prisma.affiliateCode.findMany({
        where: { userId }
      }),

      // Affiliate-Anfragen
      prisma.affiliateRequest.findMany({
        where: { userId }
      }),

      // Affiliate-Einnahmen
      prisma.affiliateEarning.findMany({
        where: { userId }
      }),

      // Affiliate-Auszahlungen
      prisma.affiliatePayout.findMany({
        where: { userId }
      }),

      // Affiliate-Code-Nutzungen
      prisma.affiliateCodeUsage.findMany({
        where: { userId }
      }),

      // IPv4-Zuweisungen
      prisma.iPv4Assignment.findMany({
        where: { userId }
      }),

      // IPv4-Reservierungen
      prisma.iPv4Reservation.findMany({
        where: {
          OR: [
            { userId },
            { reservedBy: userId }
          ]
        }
      }),

      // SDN-Netzwerke
      prisma.sDNNetwork.findMany({
        where: { userId }
      }),

      // VXLAN-Konfigurationen
      prisma.vXLANConfig.findMany({
        where: { userId }
      }),

      // Verifizierungsdokumente
      prisma.verificationDocument.findMany({
        where: { userId },
        select: {
          id: true,
          documentType: true,
          fileName: true,
          fileSize: true,
          mimeType: true,
          status: true,
          uploadedAt: true,
          verifiedAt: true,
          rejectionReason: true,
          verificationType: true
          // filePath und storedName werden aus Sicherheitsgründen nicht exportiert
        }
      }),

      // Geschäftsdetails
      prisma.businessDetails.findUnique({
        where: { userId }
      }),

      // Preisanpassungsprotokolle
      prisma.priceAdjustmentLog.findMany({
        where: { changedBy: userId }
      }),

      // Konto-Upgrade-Anfrage
      prisma.accountUpgradeRequest.findUnique({
        where: { userId }
      }),

      // Aktivitätsprotokolle
      safeQuery(
        () => (prisma as any).activityLog.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' }
        }),
        []
      ),

      // Abgelehnte Warnungen
      prisma.dismissedAlert.findMany({
        where: { dismissedBy: userId }
      })
    ]);

    // Exportdaten zusammenstellen
    const exportData = {
      metadata: {
        exportDate: new Date().toISOString(),
        exportType: 'GDPR_DATA_EXPORT',
        userId: userId,
        dataProtectionNote: 'Diese Datei enthält alle persönlichen Daten, die wir über Sie gespeichert haben, gemäß Artikel 15 der DSGVO.'
      },
      profile: user,
      addresses: addresses,
      security: {
        sessions: sessions,
        twoFactorEnabled: twoFactor?.isEnabled || false
      },
      financial: {
        transactions: transactions,
        invoices: invoices,
        invoiceQueue: invoiceQueue
      },
      support: {
        tickets: tickets,
        comments: ticketComments
      },
      files: files,
      services: {
        services: services,
        permissions: servicePermissions,
        orders: orders,
        deletionRequests: deletionRequests
      },
      notifications: notifications,
      affiliate: {
        codes: affiliateCodes,
        requests: affiliateRequests,
        earnings: affiliateEarnings,
        payouts: affiliatePayouts,
        codeUsages: affiliateCodeUsages
      },
      networking: {
        ipv4Assignments: ipv4Assignments,
        ipv4Reservations: ipv4Reservations,
        sdnNetworks: sdnNetworks,
        vxlanConfigs: vxlanConfigs
      },
      verification: {
        documents: verificationDocuments,
        businessDetails: businessDetails,
        upgradeRequest: accountUpgradeRequest
      },
      priceAdjustments: priceAdjustmentLogs,
      activityLogs: activityLogs,
      dismissedAlerts: dismissedAlerts,
      statistics: {
        totalTransactions: transactions.length,
        totalInvoices: invoices.length,
        totalTickets: tickets.length,
        totalServices: services.length,
        totalOrders: orders.length,
        totalActivityLogs: Array.isArray(activityLogs) ? activityLogs.length : 0
      }
    };

    // JSON-Antwort mit Download-Headern
    const jsonString = JSON.stringify(exportData, null, 2);
    const fileName = `gdpr-export-${userId}-${Date.now()}.json`;

    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('GDPR Export Error:', error);
    return NextResponse.json(
      { error: 'Fehler beim Exportieren der Daten' },
      { status: 500 }
    );
  }
}

