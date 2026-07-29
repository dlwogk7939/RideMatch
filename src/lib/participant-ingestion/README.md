# Participant ingestion adapters

Every input source implements:

```ts
interface ParticipantInputAdapter<TInput> {
  parse(input: TInput): Promise<NormalizedParticipantInput[]>;
}
```

Adapters parse source-specific data only. The shared normalization, validation,
geocoding, and persistence pipeline remains unchanged. The MVP implements manual
and registration-form adapters. Spreadsheet adapter files are intentionally not
created until their real preview and column-mapping workflows are implemented.
