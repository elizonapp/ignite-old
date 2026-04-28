import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import { prisma } from '@/lib/prisma';

export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json();
    
    // Extract form data
    const {
      // Company fields
      incidentDate,
      incidentTime,
      outageDuration,
      outageDurationUnit,
      affectedServices,
      damageCause,
      damageCauseOther,
      originKnown,
      originDescription,
      revenueLoss,
      revenueLossAmount,
      revenueProofFile,
      economicDamage,
      economicDamageAmount,
      economicProofFile,
      ownResponsibility,
      // Personal fields
      affectedService,
      serviceIssue,
      serviceIssueType,
      serviceIssueOther,
      additionalProblems,
      outageDetection,
      outageDetectionOther,
      ownResponsibilityPrivate,
      dataLoss,
      // Common fields
      claimCompensation,
      compensationAmount,
      compensationCalculation,
      compensationDocuments,
      contactEmail,
      contactPhone,
      additionalNotes,
      signature,
      selectedAddress,
      // Confirmations
      authorizedToReport,
      confirmTruthfulness,
      confirmDataSharing
    } = body;

    // Validation
    if (!contactEmail || !signature) {
      return NextResponse.json(
        { error: 'E-Mail-Adresse und Unterschrift sind erforderlich' },
        { status: 400 }
      );
    }

    if (!confirmTruthfulness || !confirmDataSharing) {
      return NextResponse.json(
        { error: 'Bitte bestätigen Sie alle erforderlichen Zustimmungen' },
        { status: 400 }
      );
    }

    if (user.accountType === 'BUSINESS' && !authorizedToReport) {
      return NextResponse.json(
        { error: 'Unternehmensmeldungen erfordern eine Berechtigungserklärung' },
        { status: 400 }
      );
    }

    if (!selectedAddress) {
      return NextResponse.json(
        { error: 'Bitte wählen Sie eine Adresse aus' },
        { status: 400 }
      );
    }

    // Create insurance claim
    const claim = await (prisma as any).insuranceClaim.create({
      data: {
        userId: user.id,
        accountType: user.accountType,
        // Company fields
        incidentDate: incidentDate || null,
        incidentTime: incidentTime || null,
        outageDuration: outageDuration || null,
        outageDurationUnit: outageDurationUnit || null,
        affectedServices: affectedServices ? JSON.stringify(affectedServices) : null,
        damageCause: damageCause || null,
        damageCauseOther: damageCauseOther || null,
        originKnown: originKnown || false,
        originDescription: originDescription || null,
        revenueLoss: revenueLoss || false,
        revenueLossAmount: revenueLossAmount || null,
        revenueProofFile: revenueProofFile || null,
        economicDamage: economicDamage || false,
        economicDamageAmount: economicDamageAmount || null,
        economicProofFile: economicProofFile || null,
        ownResponsibility: ownResponsibility || null,
        // Personal fields
        affectedService: affectedService || null,
        serviceIssue: serviceIssue || false,
        serviceIssueType: serviceIssueType || null,
        serviceIssueOther: serviceIssueOther || null,
        additionalProblems: additionalProblems ? JSON.stringify(additionalProblems) : null,
        outageDetection: outageDetection || null,
        outageDetectionOther: outageDetectionOther || null,
        ownResponsibilityPrivate: ownResponsibilityPrivate || null,
        dataLoss: dataLoss || false,
        // Common fields
        claimCompensation: claimCompensation || false,
        compensationAmount: compensationAmount || null,
        compensationCalculation: compensationCalculation || null,
        compensationDocuments: compensationDocuments ? JSON.stringify(compensationDocuments) : null,
        contactEmail,
        contactPhone: contactPhone || null,
        additionalNotes: additionalNotes || null,
        signature,
        selectedAddress: JSON.stringify(selectedAddress),
        // Confirmations
        authorizedToReport: authorizedToReport || false,
        confirmTruthfulness,
        confirmDataSharing,
        status: 'PENDING'
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Ihre Schadenmeldung wurde erfolgreich eingereicht',
      claim
    });
  } catch (error) {
    console.error('Create insurance claim error:', error);
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    );
  }
});

