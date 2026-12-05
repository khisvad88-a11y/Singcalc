# Interface editing (prepared for the test Site)

Use "Редактировать интерфейс" to stage appearance changes. Editable text is shown in outlined fields. Tabs, machine modules and order sections can be reordered using drag handles or the earlier/later buttons. Type cards retain their drag handles and keyboard controls. Changes to appearance and type-card order made in this mode are staged until "Сохранить оформление"; "Отмена" discards the draft. "Оформление по умолчанию" resets the draft and still requires saving.

The committed appearance is an optional `uiSettings` field in the existing authenticated account snapshot. Old records and backups without it remain valid; no SQL migration is required. Deploy the updated Worker API together with the browser application: the previous API rejects this additional field. Formula values, prices and other business data are not stored in appearance overrides. Normal business editors remain separate from this mode.

This change is prepared locally only. Publication requires reconnecting Sites in the chat. The deployed test and working Sites have not been updated with this editor.
