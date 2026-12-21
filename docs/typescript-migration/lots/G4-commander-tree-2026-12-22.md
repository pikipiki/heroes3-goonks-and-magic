# Cycle de vie du sélecteur du commandant

La vue de l’arbre crée seulement les commandes qu’elle présente. Le propriétaire du sélecteur libère sa racine MUI avant le retrait et il crée un sélecteur neuf quand on revient aux compétences. Le test vérifie trois cycles et conserve l’état de l’arbre et les commandes natives. La source demande trois revalidations natives distinctes avant intégration.
