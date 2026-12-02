import React, { useEffect, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { type PrivateProfileInfo } from "@/src/auth";
import { useFxLanguage } from "@/src/fxLanguage";
import { CrownField } from "@/src/components/CrownAuthShell";
import { Body, Heading, Icon, Label, MetalTexture } from "@/src/components/ui";

export const emptyPrivateInfo = (): PrivateProfileInfo => ({
  age: null, role: null, body_type: null, into: "", kinks: [],
});
const AGES = Array.from({ length: 82 }, (_, i) => String(18 + i));
const ROLES = ["Top", "Vers", "Btm"];
const BODY_TYPES = ["Slim", "Fit", "Muscular", "Average", "Stocky", "Chubby", "Large"];
const KINKS = ["Body Hair", "Jockstraps", "Uniforms", "Masks", "Edging", "BDSM", "Feet", "Hands", "Leather", "Rubber", "Sportswear", "Underwear"];

function CenteredList({ label, options, selected, limit = 1, onAccept, es, testID }: {
  label: string; options: string[]; selected: string[]; limit?: number;
  onAccept: (value: string[]) => void; es: boolean; testID: string;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== "web" || !open || typeof document === "undefined") return;
    const sheet = document.createElement("style");
    sheet.textContent = '[data-testid="fx-profile-picker-scroll"] { scrollbar-width: thin; scrollbar-color: #416b82 #081722; } [data-testid="fx-profile-picker-scroll"]::-webkit-scrollbar { width: 5px; } [data-testid="fx-profile-picker-scroll"]::-webkit-scrollbar-track { background: #081722; } [data-testid="fx-profile-picker-scroll"]::-webkit-scrollbar-thumb { background: #416b82; border-radius: 5px; }';
    document.head.appendChild(sheet);
    return () => { sheet.remove(); };
  }, [open]);
  const [draft, setDraft] = useState<string[]>([]);
  const toggle = (item: string) => setDraft(old => old.includes(item)
    ? old.filter(v => v !== item)
    : limit === 1 ? [item] : old.length < limit ? [...old, item] : old);
  return <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 5 }}>
    <Label>{label}</Label>
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label}
      onPress={() => { setDraft([...selected]); setOpen(true); }}
      style={styles.field}>
      <Body style={{ flex: 1, color: selected.length ? "#E7E6E0" : "#91A7B5" }}>
        {selected.length ? selected.join(" · ") : es ? "Seleccionar" : "Select"}
      </Body>
      <Icon name="chevron-down" size={17} color="#91A7B5" />
    </Pressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={styles.scrim}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <MetalTexture opacity={0.65} />
          <View style={styles.titleRow}>
            <Heading size={23} style={{ flex: 1 }}>{label}</Heading>
            <Pressable accessibilityRole="button" accessibilityLabel={es ? "Cerrar" : "Close"} onPress={() => setOpen(false)} style={styles.touch}>
              <Icon name="x" size={20} color="#B65B50" />
            </Pressable>
          </View>
          <ScrollView testID="fx-profile-picker-scroll" style={{ flexGrow: 0, maxHeight: 300 }} contentContainerStyle={{ paddingVertical: 4 }} showsVerticalScrollIndicator={options.length > 7} keyboardShouldPersistTaps="handled">
            {options.map(item => {
              const checked = draft.includes(item);
              const disabled = limit > 1 && draft.length >= limit && !checked;
              return <Pressable key={item} testID={testID + "-option-" + item}
                accessibilityRole="checkbox" accessibilityState={{ checked, disabled }}
                disabled={disabled} onPress={() => toggle(item)} style={[styles.option, checked && styles.selectedOption]}>
                <View style={{ width: 24 }} />
                <Body style={{ flex: 1, textAlign: "center", color: disabled ? "#657A85" : checked ? "#E7E6E0" : "#B7CBD4" }}>{item}</Body>
                <View style={{ width: 24 }}>{checked ? <Icon name="check" size={21} color="#43B879" /> : null}</View>
              </Pressable>;
            })}
          </ScrollView>
          <View style={styles.clearRow}>
            <Pressable accessibilityRole="button" onPress={() => setDraft([])} style={styles.touch}>
              <Label>{es ? "LIMPIAR" : "CLEAR"}</Label>
            </Pressable>
            <Body style={{ color: draft.length === limit ? "#43B879" : "#91A7B5" }}>{draft.length}/{limit}</Body>
          </View>
          <Pressable testID={testID + "-accept"} accessibilityRole="button" style={styles.accept}
            onPress={() => { onAccept(draft); setOpen(false); }}>
            <Heading size={18}>{es ? "ACEPTAR" : "ACCEPT"}</Heading>
          </Pressable>
        </View>
      </View>
    </Modal>
  </View>;
}

export function FxProfileInfo({ value, onChange }: { value: PrivateProfileInfo; onChange: (v: PrivateProfileInfo) => void }) {
  const es = useFxLanguage() === "es";
  return <View testID="fx-profile-info" style={styles.info}>
    <View style={styles.titleRow}>
      <Heading size={21}>INFO</Heading>
      <Icon name="lock" color="#C3A369" size={17} />
    </View>
    <Body style={{ fontSize: 12, color: "#9DB5C1" }}>{es ? "Opcional · solo tú puedes ver esta información." : "Optional · only you can see this info."}</Body>
    <View style={styles.twoFields}>
    <CenteredList testID="profile-age" label={es ? "EDAD" : "AGE"} es={es} options={AGES} selected={value.age == null ? [] : [String(value.age)]} onAccept={v => onChange({ ...value, age: v.length ? Number(v[0]) : null })} />
    <CenteredList testID="profile-role" label={es ? "ROL" : "ROLE"} es={es} options={ROLES} selected={value.role ? [value.role] : []} onAccept={v => onChange({ ...value, role: v[0] ?? null })} />
    </View>
    <CenteredList testID="profile-body-type" label={es ? "TIPO DE CUERPO" : "BODY TYPE"} es={es} options={BODY_TYPES} selected={value.body_type ? [value.body_type] : []} onAccept={v => onChange({ ...value, body_type: v[0] ?? null })} />
    <CrownField testID="profile-into" label="INTO" placeholder={es ? "¿Qué te gusta?" : "What are you into?"} value={value.into} onChangeText={into => onChange({ ...value, into })} multiline maxLength={240} />
    <CenteredList testID="profile-kinks" label="KINKS" es={es} options={KINKS} selected={value.kinks} limit={6} onAccept={kinks => onChange({ ...value, kinks })} />
  </View>;
}
const styles = StyleSheet.create({
  info: { borderTopWidth: 1, borderTopColor: "#365363", paddingTop: 12, gap: 9 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  twoFields: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  field: { minHeight: 44, padding: 9, borderWidth: 1, borderColor: "#365363", borderRadius: 6, backgroundColor: "rgba(2,12,20,0.22)", flexDirection: "row", alignItems: "center", gap: 8 },
  scrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.74)", justifyContent: "center", alignItems: "center", padding: 14 },
  dialog: { width: "100%", maxWidth: 480, maxHeight: "86%", backgroundColor: "#081722", borderColor: "#426579", borderWidth: 1, borderRadius: 6, padding: 16, overflow: "hidden", gap: 8 },
  selectedOption: { backgroundColor: "rgba(65,107,130,0.26)", borderRadius: 5 },
  option: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  touch: { minWidth: 44, minHeight: 44, justifyContent: "center", alignItems: "center" },
  clearRow: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 12 },
  accept: { borderTopWidth: 1, borderTopColor: "#365363", minHeight: 52, alignItems: "center", justifyContent: "center" },
});
