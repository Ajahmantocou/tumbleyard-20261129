# Catatan Fisika

Tumbleyard adalah sandbox fisika 2D: benda-benda dijatuhkan, ditumpuk, dan dirobohkan di bawah simulasi fisika sederhana. Catatan ini menjelaskan konsep di baliknya.

## Gravitasi

Setiap benda yang tidak ditopang dipercepat ke bawah oleh gravitasi. Semakin lama benda jatuh bebas, semakin cepat geraknya, sampai ia menabrak lantai atau benda lain. Mengubah arah atau kekuatan gravitasi mengubah seluruh perilaku tumpukan, karena semua benda merespons gaya yang sama.

## Kecepatan (velocity)

Kecepatan adalah perubahan posisi per langkah simulasi, lengkap dengan arahnya. Pada integrasi Verlet, kecepatan tidak disimpan terpisah: ia tersirat dari selisih posisi sekarang dan posisi sebelumnya. Melempar benda berarti memberinya kecepatan awal; setelah itu gravitasi dan tumbukan yang mengubah geraknya.

## Tumbukan (collision)

Saat dua benda tumpang tindih, simulasi mendorong keduanya keluar dari tumpang tindih itu (resolusi constraint) dan menyesuaikan geraknya. Gesekan membuat benda melambat saat bergeser di permukaan benda lain, sedangkan pantulan (restitusi) menentukan seberapa memantul benda setelah menabrak. Iterasi constraint yang lebih banyak membuat tumpukan terasa lebih kaku dan stabil, dengan biaya komputasi lebih besar.

## Kestabilan tumpukan

- Alas yang lebar dan benda berat di bawah membuat tumpukan lebih stabil daripada menara sempit.
- Tumpukan roboh saat pusat massa gabungannya keluar dari bidang tumpuan alasnya.
- Benda bundar mudah menggelinding; benda bersisi datar saling mengunci dan lebih tenang.
- Gesekan antarpermukaan membantu tumpukan bertahan, sedangkan permukaan licin membuatnya mudah bergeser dan runtuh.
