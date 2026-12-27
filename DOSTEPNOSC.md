# Dostępność: CappyPasta-Unreal-Engine

Cel: WCAG 2.2, poziom AA. Wzorzec: cappy-a11y v1.
Ostatni przegląd: 2026-12-27 (axe-core w Chrome, skrypt przechodzący ekran startowy klawiszem Tab, szerokość 320 px czyli powiększenie 400%).

Czytnik ekranu (NVDA) i test ręczny: jeszcze nie wykonane.

Błędy WCAG w axe przed i po poprawkach: 262 → 170. Liczone łącznie na 76 ekranach, po polsku i angielsku, przy 1280 i 320 px. Test automatyczny wykrywa tylko część problemów.

## Spełnione

- [x] Jest link „Przejdź do treści” (2.4.1), główny obszar strony, nagłówek główny (1.3.1)
- [x] Klawisz Tab na ekranie startowym przechodzi przez 84 elementów i wraca na początek. Każdy ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Sprawdzone okno ma nazwę, przejmuje fokus, zamyka się klawiszem Esc, oddaje fokus przyciskowi (2.4.3, 4.1.2)
- [x] „Lista elementów” pokazuje węzły, piny i połączenia Blueprintu. Można z niej łączyć piny i usuwać węzły bez przeciągania (1.1.1, 2.5.7)
- [x] Płótno z klawiatury: Page Down i Page Up chodzą po elementach, strzałki przesuwają, a czytnik słyszy nazwę i położenie (2.1.1, 4.1.3)
- [x] Klawiatura na dalszych ekranach: skrypt przeszedł klawiszem Tab 19 ekranów. Nigdzie się nie zaciął, a każdy element ma nazwę (2.1.1, 2.1.2, 4.1.2)
- [x] Okna: Esc zamyka sprawdzone okno (2.1.2)
- [x] Cały kurs jest też po angielsku, w folderze `en/` (3.1.1). Rozwiązania wszystkich 37 lekcji przechodzą test w obu językach

## Do zrobienia

- [ ] Test z NVDA i ręczny test klawiaturą.

## Znane ograniczenia

- Piny w grafie są mniejsze niż 24 px, gdy graf jest oddalony. Można go przybliżyć albo łączyć piny z „Listy elementów”, gdzie przyciski są duże.

## Zgłaszanie problemów

Problemy z dostępnością: zakładka Issues w tym repozytorium albo kontakt przez cappysoft.pl.
