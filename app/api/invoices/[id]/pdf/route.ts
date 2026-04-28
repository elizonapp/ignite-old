"use server"
import { promises as fs } from 'fs';
import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { getUserFromSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sevdeskService } from '@/lib/sevdesk';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        
        // Check authentication
        const user = await getUserFromSession(request);
        if (!user) {
            return new Response('Nicht autorisiert', { status: 401 });
        }

        // SECURITY FIX: Enhanced invoice access validation
        const invoice = await prisma.invoice.findUnique({
            where: { id },
            select: {
                id: true,
                userId: true,
                number: true,
                amount: true,
                description: true,
                status: true,
                createdAt: true,
                dueDate: true
            }
        });

        if (!invoice) {
            return new Response('Invoice not found', { status: 404 });
        }

        // SECURITY FIX: Strict access control
        if (invoice.userId !== user.id && user.role !== 'ADMIN') {
            return new Response('Zugriff verweigert', { status: 403 });
        }

        // SECURITY FIX: Validate invoice ID format
        if (!/^[a-zA-Z0-9-_]+$/.test(id)) {
            return new Response('Invalid invoice ID format', { status: 400 });
        }

        // Try to serve existing PDF first
        const pdfPath = path.join(process.cwd(), 'invoices', `${id}.pdf`);

        try {
            const pdfBuffer = await fs.readFile(pdfPath);
            return new Response(new Uint8Array(pdfBuffer), {
                status: 200,
                headers: {
                    'Content-Type': 'application/pdf',
                    'Content-Disposition': `inline; filename="${invoice.number}.pdf"`,
                },
            });
        } catch (fileError) {
            // File doesn't exist, generate new PDF
        }

        let pdfBuffer: Buffer;
        
        try {
            // Try SevDesk integration first
            if (sevdeskService.isConfigured()) {
                console.log('Generating PDF using SevDesk API...');
                
                // If invoice has sevdeskId, use direct PDF download
                const invoiceSevdeskId = (invoice as any).sevdeskId;
                if (invoiceSevdeskId) {
                    console.log(`Using existing SevDesk invoice ${invoiceSevdeskId} for PDF generation`);
                    pdfBuffer = await sevdeskService.downloadInvoice(invoiceSevdeskId);
                } else {
                    // Create invoice and generate PDF
                    pdfBuffer = await sevdeskService.createInvoiceAndGeneratePDF(invoice, user);
                }
                
                // Cache the PDF file for future requests
                try {
                    const invoicesDir = path.join(process.cwd(), 'invoices');
                    await fs.mkdir(invoicesDir, { recursive: true });
                    await fs.writeFile(pdfPath, pdfBuffer);
                } catch (cacheError) {
                    console.warn('Failed to cache PDF file:', cacheError);
                }
            } else {
                // Fallback to simple PDF generation
                console.log('SevDesk not configured, using fallback PDF generation...');
                const pdfContent = generateSimplePDF(invoice);
                pdfBuffer = Buffer.from(pdfContent, 'binary');
            }
        } catch (sevdeskError) {
            console.error('SevDesk PDF generation failed, falling back to simple PDF:', sevdeskError);
            const pdfContent = generateSimplePDF(invoice);
            pdfBuffer = Buffer.from(pdfContent, 'binary');
        }

        return new Response(new Uint8Array(pdfBuffer), {
            status: 200,
            headers: {
                'Content-Type': 'application/pdf',
                'Content-Disposition': `inline; filename="${invoice.number}.pdf"`,
            },
        });
    } catch (error) {
        console.error('PDF generation error:', error);
        return new Response('Error generating PDF', { status: 500 });
    }
}

function generateSimplePDF(invoice: any): string {
    // Simple PDF-like content for demonstration
    // In a real application, you'd use a library like PDFKit or Puppeteer
    return `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
/Resources <<
/Font <<
/F1 <<
/Type /Font
/Subtype /Type1
/BaseFont /Helvetica
>>
>>
>>
>>
endobj
4 0 obj
<<
/Length 200
>>
stream
BT
/F1 12 Tf
50 750 Td
(Invoice: ${invoice.number}) Tj
0 -20 Td
(Amount: €${invoice.amount}) Tj
0 -20 Td
(Description: ${invoice.description}) Tj
0 -20 Td
(Status: ${invoice.status}) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000356 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
608
%%EOF`
}