import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MetalPanel } from './CrownAuthShell';
import { Body, Heading, Icon } from './ui';
import { colors, fonts } from '@/src/theme';
import { useFxLanguage, setFxLanguage, type FxLanguage } from '@/src/fxLanguage';
export function FxLanguageSettings() {
  const lang = useFxLanguage();
  const [busy,setBusy] = useState(false);
  const [failed,setFailed] = useState(false);
  const choose = async (next: FxLanguage) => {
    if (busy || next === lang) return;
    setBusy(true); setFailed(false);
    try { await setFxLanguage(next); } catch { setFailed(true); } finally { setBusy(false); }
  };
  return <View style={{ gap: 12 }}>
    <View style={{flexDirection:'row',alignItems:'center',gap:10}}>
      <Icon name="globe" size={20} color={colors.authHighlight}/>
      <Heading size={20}>{lang === 'en' ? 'Language' : 'Idioma'}</Heading>
    </View>
    <Body>{lang === 'en' ? 'Your vibe, your language. Saved on this device.' : 'Tu espacio, tu idioma. Se guarda en este dispositivo.'}</Body>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
      {(['en','es'] as const).map(value => <Pressable key={value} testID={'fx-language-'+value} accessibilityRole="button" accessibilityLabel={value === 'en' ? 'English' : 'Español'} accessibilityState={{selected:lang===value,disabled:busy}} disabled={busy} onPress={()=>{void choose(value);}} style={{flex:1,minWidth:100,minHeight:44,borderRadius:6,borderWidth:1,borderColor:lang===value?colors.authHighlight:colors.authMetal,backgroundColor:lang===value?'#15374C':'#081722',alignItems:'center',justifyContent:'center'}}>
        <Text style={{fontFamily:fonts.display,color:colors.authText,fontSize:17,letterSpacing:1}}>{value === 'en' ? 'ENGLISH' : 'ESPAÑOL'}</Text>
      </Pressable>)}
    </View>
    {failed ? <Body style={{color:colors.onError}}>{lang==='en'?'Could not save your language.':'No se pudo guardar el idioma.'}</Body>:null}
  </View>;
}
