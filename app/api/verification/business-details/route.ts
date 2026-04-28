import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

// GET /api/verification/business-details - Get business details
export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {
    if (user.accountType !== 'BUSINESS') {
      return NextResponse.json(
        { error: 'Nur für Geschäftskonten verfügbar' },
        { status: 403 }
      )
    }

    const businessDetails = await prisma.businessDetails.findUnique({
      where: { userId: user.id }
    })

    return NextResponse.json({ businessDetails })
  } catch (error) {
    console.error('Get business details error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})

// POST /api/verification/business-details - Create or update business details
export const POST = withAuth(async (request: NextRequest, user: any) => {
  try {
    if (user.accountType !== 'BUSINESS') {
      return NextResponse.json(
        { error: 'Nur für Geschäftskonten verfügbar' },
        { status: 403 }
      )
    }

    const {
      companyName,
      taxNumber,
      vatNumber,
      businessType,
      isRegisteredBusiness,
      isRegisteredVerein,
      isSociety,
      isAuthorizedPerson,
      hasHandelsregister,
      hasGewerbeanmeldung
    } = await request.json()

    if (!companyName || !businessType) {
      return NextResponse.json(
        { error: 'Firmenname und Geschäftstyp sind erforderlich' },
        { status: 400 }
      )
    }

    const validBusinessTypes = ['INDIVIDUAL', 'VEREIN', 'GESELLSCHAFT', 'CORPORATION']
    if (!validBusinessTypes.includes(businessType)) {
      return NextResponse.json(
        { error: 'Ungültiger Geschäftstyp' },
        { status: 400 }
      )
    }

    // Check if business details already exist
    const existingDetails = await prisma.businessDetails.findUnique({
      where: { userId: user.id }
    })

    let businessDetails
    if (existingDetails) {
      businessDetails = await prisma.businessDetails.update({
        where: { userId: user.id },
        data: {
          companyName,
          taxNumber: taxNumber || null,
          vatNumber: vatNumber || null,
          businessType,
          isRegisteredBusiness: Boolean(isRegisteredBusiness),
          isRegisteredVerein: Boolean(isRegisteredVerein),
          isSociety: Boolean(isSociety),
          isAuthorizedPerson: Boolean(isAuthorizedPerson),
          hasHandelsregister: Boolean(hasHandelsregister),
          hasGewerbeanmeldung: Boolean(hasGewerbeanmeldung)
        }
      })
    } else {
      businessDetails = await prisma.businessDetails.create({
        data: {
          userId: user.id,
          companyName,
          taxNumber: taxNumber || null,
          vatNumber: vatNumber || null,
          businessType,
          isRegisteredBusiness: Boolean(isRegisteredBusiness),
          isRegisteredVerein: Boolean(isRegisteredVerein),
          isSociety: Boolean(isSociety),
          isAuthorizedPerson: Boolean(isAuthorizedPerson),
          hasHandelsregister: Boolean(hasHandelsregister),
          hasGewerbeanmeldung: Boolean(hasGewerbeanmeldung)
        }
      })
    }

    return NextResponse.json({
      message: 'Geschäftsdetails erfolgreich gespeichert',
      businessDetails
    })
  } catch (error) {
    console.error('Save business details error:', error)
    return NextResponse.json(
      { error: 'Interner Serverfehler' },
      { status: 500 }
    )
  }
})
