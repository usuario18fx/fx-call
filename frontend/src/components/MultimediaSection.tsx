import { fxT, useFxLanguage } from '@/src/fxLanguage';
import React, { useState } from "react";
import { View } from "react-native";

import { ChipRow } from "./host-panels";
import { Badge, Body, Button, Card, Heading, Icon, Label } from "./ui";
import { colors, spacing } from "@/src/theme";

/** Navigation destination only. Never fabricates uploads, users, expiry or shared media. */
export function MultimediaSection() {
  useFxLanguage();
  const [tab, setTab] = useState<"videos" | "albums" | "images">("albums");
  return <View testID="multimedia-section" style={{ gap: spacing.lg }}>
    <View style={{ gap: spacing.sm }}><Heading size={24}>{fxT("Multimedia")}</Heading><Badge label="En preparación · sin conexión a biblioteca" icon="info" tone="neutral" /></View>
    <Body style={{ color: colors.muted }}>Tu espacio para compartir videos, imágenes y álbumes entre usuarios.</Body>
    <ChipRow options={[{ key: "videos", label: "Videos" }, { key: "albums", label: "Álbumes" }, { key: "images", label: "Imágenes" }]} value={tab} onChange={setTab} testPrefix="multimedia-filter" tone="studio" />
    <Card style={{ gap: spacing.lg, borderColor: colors.studioStroke }} testID="multimedia-not-connected">
      <Icon name={tab === "videos" ? "film" : tab === "albums" ? "images" : "image"} size={42} color={colors.studioAccent} />
      <Heading size={20}>{tab === "videos" ? "Videos compartidos" : tab === "albums" ? "Álbumes compartidos" : "Imágenes compartidas"}</Heading>
      <Body>Esta sección ya tiene acceso desde ROOM. La biblioteca, las subidas y los permisos de álbum todavía no están implementados.</Body>
      <Label>No se han cargado archivos ni datos de otros usuarios.</Label>
      <Button testID="multimedia-upload-unavailable" label="Agregar contenido · próximamente" icon="plus" variant="secondary" disabled onPress={() => {}} />
    </Card>
    <Body style={{ color: colors.muted, fontSize: 12 }}>Pendiente: elegir destinatarios, vigencia del acceso, bloqueo, edición y eliminación por el propietario. No se comparte ni se graba la pantalla.</Body>
  </View>;
}
