import { NextRequest, NextResponse } from 'next/server'
import { withAdmin } from '@/lib/middleware'

// Debug-Endpunkt um API-Antworten zu testen
export const GET = withAdmin(async (request: NextRequest, user: any) => {
  try {
    return NextResponse.json({
      success: true,
      message: 'Debug-Endpunkt funktioniert',
      timestamp: new Date().toISOString(),
      testData: {
        string: 'Test-String',
        number: 42,
        boolean: true,
        array: [1, 2, 3],
        object: { key: 'value' }
      }
    })
  } catch (error) {
    console.error('Debug-Endpunkt-Fehler:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Debug-Endpunkt-Fehler: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'),
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
})

export const POST = withAdmin(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json()
    
    return NextResponse.json({
      success: true,
      message: 'POST-Request erfolgreich verarbeitet',
      timestamp: new Date().toISOString(),
      receivedData: body,
      echo: 'Echo-Test erfolgreich'
    })
  } catch (error) {
    console.error('Debug-POST-Fehler:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Debug-POST-Fehler: ' + (error instanceof Error ? error.message : 'Unbekannter Fehler'),
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
})
