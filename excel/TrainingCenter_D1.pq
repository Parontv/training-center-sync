// Training Center - Power Query connector for Cloudflare D1
// Create parameters pBaseUrl (Text) and pExcelReadToken (Text) in Power Query.
// pBaseUrl example: https://training-center-sync.listaconcerti.workers.dev
// Keep pExcelReadToken private. Do not put it in a shared workbook or source control.

let
    fxD1Export = (dataset as text) as table =>
    let
        PageSize = 500,
        GetPage = (offset as number) as record =>
            Json.Document(
                Web.Contents(
                    pBaseUrl,
                    [
                        RelativePath = "excel-export",
                        Query = [
                            dataset = dataset,
                            limit = Text.From(PageSize),
                            offset = Text.From(offset)
                        ],
                        Headers = [
                            Authorization = "Bearer " & pExcelReadToken,
                            Accept = "application/json"
                        ],
                        Timeout = #duration(0, 0, 2, 0)
                    ]
                )
            ),
        First = GetPage(0),
        Pages = List.Generate(
            () => [Page = First, Offset = 0],
            each [Page] <> null,
            each
                let
                    Next = [Page][nextOffset],
                    NewPage = if Next = null then null else GetPage(Number.From(Next))
                in
                    [Page = NewPage, Offset = if Next = null then [Offset] else Number.From(Next)],
            each [Page][rows]
        ),
        Combined = List.Combine(Pages),
        Result = if List.IsEmpty(Combined) then #table({}, {}) else Table.FromRecords(Combined)
    in
        Result
in
    fxD1Export

// Create the following four separate blank queries, paste each expression,
// and name them exactly as shown:
//
// Garmin_Records:
//     fxD1Export("garmin_records")
//
// Attivita_D1:
//     fxD1Export("activities")
//
// Dettagli_Attivita_D1:
//     fxD1Export("activity_details")
//
// Giornaliero_D1:
//     fxD1Export("daily_records")
