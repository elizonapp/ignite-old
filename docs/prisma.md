## Überblick

Die Anwendung nutzt `PrismaClient` aus `@prisma/client`, um auf die Datenbank zuzugreifen. Die Initialisierung ist in `lib/prisma.ts` zentralisiert. Dadurch wird in Entwicklungsumgebungen verhindert, dass mehrere Instanzen des Clients angelegt werden, während in Produktion jeweils eine neue Instanz pro Serverprozess verwendet wird.

```3:17:lib/prisma.ts
const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })
```

## Initialisierung

- **Singleton-Prinzip**: In `NODE_ENV !== 'production'` wird der Client auf `globalThis` gepuffert (`globalForPrisma.prisma = prisma`). So bleiben Hot-Reloads in Next.js stabil.
- **Logging**: In Entwicklung werden `warn`- und `error`-Logs ausgegeben; in Produktion nur `error`.
- **Konfiguration**: Die Verbindung nutzt die Umgebungsvariable `DATABASE_URL`. Diese muss vor dem Start gesetzt sein (z. B. in `.env`).

## Verwendung in API-Routen

- **Import**: API-Routen importieren `prisma` aus `lib/prisma`. Optional steht `realPrismaClient` für spezielle Test- oder Utility-Szenarien bereit.
- **Transaktionen**: Für zusammenhängende Schreiboperationen sollte `prisma.$transaction()` verwendet werden.
- **Fehlerbehandlung**: Prisma-Fehler (`Prisma.PrismaClientKnownRequestError`, `Prisma.PrismaClientInitializationError`, …) sollten in den Routen explizit abgefangen werden, um konsistente HTTP-Antworten (z. B. 400/409/500) zu liefern.

## Frontend-Anbindung

- **Server Actions & Route Handler**: Frontend-Komponenten interagieren über Route-Handler in `app/api/**`. Diese Handler nutzen `prisma`, um Inhalte für React-Server- und Client-Komponenten bereitzustellen.
- **Caching**: Mutations-Endpunkte sollten `revalidatePath()` bzw. `revalidateTag()` aufrufen, falls Daten in statisch gerenderten Bereichen erscheinen.

## Best Practices

- **Lifecycle**: Keine neuen `PrismaClient`-Instanzen in einzelnen Handlern erstellen. Immer `lib/prisma.ts` verwenden.
- **Schließen**: In Serverless-Umgebungen muss der Client nicht manuell geschlossen werden; in Scripts (`node scripts/…`) sollte `await prisma.$disconnect()` beim Prozessende aufgerufen werden.
- **Migrations**: `npx prisma migrate deploy` wird in Deployment-Pipelines ausgeführt, um Schemaänderungen anzuwenden.
- **Validierung**: Eingaben vor dem Speichern validieren (z. B. mit `zod`), um Datenbankfehler zu reduzieren.

## Relevante Dateien

- `lib/prisma.ts`
- Prisma-Schema (`prisma/schema.prisma`)
- `app/api/**` Route-Handler, die `prisma` importieren


